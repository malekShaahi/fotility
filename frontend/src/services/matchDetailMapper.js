// Maps the raw, deeply-nested /matches/:id backend payload into the
// flat shape the match/* components consume.
//
// Supports multiple backend formats:
//
//   FORMAT A (legacy — header-based):
//     header.events.{homeTeamGoals, awayTeamGoals, homeTeamRedCards, awayTeamRedCards}
//     header.status — started, finished, reason, liveTime
//     header.teams[0,1] — name, score, id, imageUrl, fifaRank
//     content.lineup.{homeTeam,awayTeam}.starters[].name
//
//   FORMAT B (general-based, playerInfo wrapper):
//     general.homeTeam / awayTeam — id, name, teamLogo
//     content.lineup.{homeTeam,awayTeam}.starters[].playerInfo
//
//   FORMAT C (minimal — bare IDs, $date wrappers):
//     general.homeTeam / awayTeam — { id } only (names from matchName or lineup)
//     general.matchTimeUTCDate — { "$date": "..." } (MongoDB extended JSON)
//     content.lineup.starters — [{ id }] only (no names/positions)
//     content.stats / content.playerStats — null

import { safeStat, formatKickoffFull } from "@/utils/formatters";

// ─── Helpers ───────────────────────────────────────────────────────

function teamLogoUrl(teamId) {
  if (teamId == null) return null;
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}.png`;
}

/**
 * Unwrap a MongoDB $date object or return the value as-is.
 * Handles: { "$date": "2025-09-12T14:30:00.000Z" }, "2025-09-12T14:30:00.000Z", null
 */
function unwrapDate(val) {
  if (val == null) return null;
  if (typeof val === "string") return val;
  if (typeof val === "object" && val.$date) return val.$date;
  return null;
}

/**
 * Extract team names from general.matchName when general.homeTeam/awayTeam
 * lack a name field.  matchName format: "TeamA-vs-TeamB_Fri, Sep 12, 2025, 14:30 UTC"
 */
function parseTeamNamesFromMatchName(matchName) {
  if (!matchName || typeof matchName !== "string") return { home: null, away: null };
  const namePart = matchName.split("_")[0] || "";
  const vsIdx = namePart.indexOf("-vs-");
  if (vsIdx === -1) return { home: null, away: null };
  return {
    home: namePart.slice(0, vsIdx).trim() || null,
    away: namePart.slice(vsIdx + 4).trim() || null,
  };
}

/**
 * Extract the surname (last word) from a full name.
 * "Lamine Yamal" -> "Yamal", "Virgil van Dijk" -> "Dijk"
 */
function toSurname(name) {
  if (!name) return null;
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : trimmed;
}

function positionBucket(positionId) {
  if (positionId == null) return "MF";
  const n = Number(positionId);
  if (!Number.isFinite(n)) return "MF";
  if (n < 20) return "GK";
  if (n < 60) return "DF";
  if (n < 90) return "MF";
  return "FW";
}

/**
 * Parse a formation string ("4-1-4-1", "5-3-2", "4-2-3-1", …) into its
 * outfield lines.  Returns e.g. [4,1,4,1], or null when the string is
 * missing/invalid or the lines do not add up to the 10 outfield players.
 *
 * The formation string is the authoritative pitch layout: positionId
 * bucketing alone mangles hybrid formations (a DM listed as CB, a winger
 * listed as MF, a withdrawn striker listed as AM …), which is how a
 * 4-1-4-1 ends up rendered as a flat 5-3-2.
 */
function parseFormationLines(formation) {
  if (!formation || typeof formation !== "string") return null;
  const parts = formation.split(/[-\u2013]/).map((s) => Number(s.trim()));
  if (parts.length < 3) return null;
  if (parts.some((n) => !Number.isFinite(n) || n <= 0)) return null;
  if (parts.reduce((a, b) => a + b, 0) !== 10) return null;
  return parts;
}

/**
 * Row index per starter when the formation string is usable.
 * starters[0] is always the goalkeeper (row 0); the remaining 10 players
 * are chunked line by line in the order the backend provides them
 * ( FotMob sends starters GK-first, then each formation line in order ).
 * Returns null when the rows cannot be derived safely.
 */
function buildFormationRows(starters, formation) {
  const arr = starters || [];
  const lines = parseFormationLines(formation);
  if (!lines || arr.length !== 11) return null;
  const rows = [0]; // goalkeeper
  lines.forEach((count, lineIdx) => {
    for (let i = 0; i < count; i++) rows.push(lineIdx + 1);
  });
  return rows.length === arr.length ? rows : null;
}

// ─── Player name/position lookup from matchFacts events ──────────
// When the API returns bare { id } players (Format C), we cross-reference
// with the matchFacts.events.events[] array which contains player names
// for goals, cards, subs, etc.

function buildPlayerLookupFromEvents(events) {
  const lookup = {}; // keyed by String(playerId)
  if (!Array.isArray(events)) return lookup;
  events.forEach((e) => {
    if (!e || typeof e !== "object") return;
    // Events can reference players in various fields
    const playerFields = [
      e.player,
      e.assistPlayer,
      e.playerIn,
      e.playerOut,
      e.injuredPlayer,
    ];
    playerFields.forEach((pf) => {
      if (!pf || typeof pf !== "object") return;
      const pid = pf.id ?? pf.playerId;
      if (pid == null) return;
      const key = String(pid);
      if (!lookup[key]) {
        lookup[key] = { name: pf.name || pf.fullName || null, lastName: pf.lastName || null, shirtNumber: pf.shirtNumber ?? null };
      } else {
        if (!lookup[key].name) lookup[key].name = pf.name || pf.fullName || null;
        if (!lookup[key].lastName) lookup[key].lastName = pf.lastName || null;
        if (lookup[key].shirtNumber == null) lookup[key].shirtNumber = pf.shirtNumber ?? null;
      }
    });
  });
  return lookup;
}

/**
 * Build a default position map for an 11-player formation.
 * When players have no positionId, we assign positions based on index
 * to create a reasonable formation layout.
 * Returns an array of { pos } for indices 0..10.
 */
function buildDefaultPositionMap(formation) {
  let counts = [1, 4, 3, 3]; // [GK, DF, MF, FW] (4-3-3 default)

  if (formation && typeof formation === "string") {
    const parts = formation.split(/[-\u2013]/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    if (parts.length >= 3 && parts.reduce((a, b) => a + b, 0) === 10) {
      // First line = defenders, last line = forwards, everything in
      // between collapses into midfield (e.g. 4-1-4-1 -> 4 DF, 5 MF, 1 FW).
      const df = parts[0] || 4;
      const fw = parts[parts.length - 1] || 3;
      const mf = parts.slice(1, -1).reduce((a, b) => a + b, 0) || 3;
      counts = [1, df, mf, fw];
    }
  }

  const positions = [{ pos: "GK" }];
  const posBuckets = ["DF", "MF", "FW"];
  counts.slice(1).forEach((count, groupIdx) => {
    const bucket = posBuckets[groupIdx];
    for (let i = 0; i < count; i++) {
      positions.push({ pos: bucket });
    }
  });
  return positions;
}

// ─── Player normalisation ─────────────────────────────────────────
// Handles three formats:
//   A: { id, name, lastName, shirtNumber, positionId, verticalLayout, ... }
//   B: { id, playerInfo: { id, name, positionId, playerIcon, ... } }
//   C: { id } only (bare ID — no name, no position)

function normalizePlayer(p, playerLookup) {
  if (!p) return null;
  // Format B: playerInfo wrapper
  if (p.playerInfo && typeof p.playerInfo === "object") {
    const pi = p.playerInfo;
    return {
      id: pi.id ?? p.id ?? null,
      name: pi.name ?? p.name ?? null,
      nameFa: pi.nameFa ?? p.nameFa ?? null,
      lastName: pi.lastName ?? null,
      shirtNumber: pi.shirtNumber ?? p.shirtNumber ?? null,
      positionId: pi.positionId ?? p.positionId ?? null,
      playerIcon: pi.playerIcon ?? null,
      isCaptain: pi.isCaptain ?? p.isCaptain ?? false,
      isCoach: pi.isCoach ?? p.isCoach ?? false,
      country: pi.country ?? null,
      team: pi.team ?? null,
      teamId: pi.teamId ?? null,
      age: pi.age ?? null,
      verticalLayout: p.verticalLayout ?? pi.verticalLayout ?? null,
      horizontalLayout: p.horizontalLayout ?? pi.horizontalLayout ?? null,
    };
  }
  // Format A / C: properties directly on the object (C has only id)
  const id = p.id ?? null;
  const lookup = playerLookup && id ? playerLookup[String(id)] : null;
  return {
    id,
    name: p.name || (lookup?.name) || null,
    nameFa: p.nameFa ?? null,
    lastName: p.lastName || (lookup?.lastName) || null,
    shirtNumber: p.shirtNumber ?? lookup?.shirtNumber ?? null,
    positionId: p.positionId ?? null,
    playerIcon: p.playerIcon ?? null,
    isCaptain: p.isCaptain ?? false,
    isCoach: p.isCoach ?? false,
    country: p.country ?? null,
    team: p.team ?? null,
    teamId: p.teamId ?? null,
    age: p.age ?? null,
    verticalLayout: p.verticalLayout ?? null,
    horizontalLayout: p.horizontalLayout ?? null,
  };
}

function mapStartXI(starters = [], playerLookup = null, formation = null, shirtLookup = null) {
  const arr = starters || [];
  const defaultPositions = buildDefaultPositionMap(formation);
  const formationRows = buildFormationRows(arr, formation);
  return arr.map((p, idx) => {
    const norm = normalizePlayer(p, playerLookup);
    const vLayout = norm?.verticalLayout;
    const hLayout = norm?.horizontalLayout;
    const x = vLayout?.x ?? hLayout?.y ?? null;
    const y = vLayout?.y ?? hLayout?.x ?? null;
    // Prefer the real positionId bucket, but when it is missing (some
    // backend payloads only send bare {id}/{name} players) fall back to the
    // formation-based default for this index.  Without this fallback every
    // position-less player would collapse into the "MF" bucket and the
    // formation rows would look scrambled.
    let pos;
    if (norm?.positionId != null) {
      pos = positionBucket(norm.positionId);
    } else if (idx < defaultPositions.length) {
      pos = defaultPositions[idx].pos;
    } else {
      pos = "MF";
    }
    return {
      id: norm?.id ?? null,
      num: norm?.shirtNumber ?? (norm?.id != null ? shirtLookup?.[String(norm.id)] : undefined) ?? null,
      name: norm?.lastName || toSurname(norm?.name) || null,
      fullName: norm?.name ?? null,
      nameFa: norm?.nameFa ?? null,
      pos,
      x,
      y,
      row: formationRows ? formationRows[idx] : null,
      playerIcon: norm?.playerIcon ?? null,
    };
  });
}

function mapSubs(subs = [], playerLookup = null, shirtLookup = null) {
  return (subs || []).map((p) => {
    const norm = normalizePlayer(p, playerLookup);
    return {
      id: norm?.id ?? null,
      num: norm?.shirtNumber ?? (norm?.id != null ? shirtLookup?.[String(norm.id)] : undefined) ?? null,
      name: norm?.lastName || toSurname(norm?.name) || null,
      fullName: norm?.name ?? null,
      nameFa: norm?.nameFa ?? null,
      pos: positionBucket(norm?.positionId),
      playerIcon: norm?.playerIcon ?? null,
    };
  });
}

/** Man of the Match: check multiple common backend field paths on the
 *  lineup player object. */
function isManOfMatch(p) {
  if (!p || typeof p !== "object") return false;
  const direct = p?.isManOfTheMatch || p?.manOfTheMatch || p?.potm;
  const perf = p?.performance;
  const perfDirect = perf?.isManOfTheMatch || perf?.manOfTheMatch || perf?.potm;
  const wrappedRating = perf?.rating;
  const wrappedIsTop = wrappedRating && typeof wrappedRating === "object" && wrappedRating.isTop;
  const piDirect = p?.playerInfo?.isManOfTheMatch || p?.playerInfo?.manOfTheMatch || p?.playerInfo?.potm;
  const piPerf = p?.playerInfo?.performance;
  const piPerfDirect = piPerf?.isManOfTheMatch || piPerf?.manOfTheMatch || piPerf?.potm;
  return !!(direct || perfDirect || wrappedIsTop || piDirect || piPerfDirect);
}

function buildMotmIds(lineupHome, lineupAway) {
  const pool = [
    ...(lineupHome?.starters || []),
    ...(lineupHome?.subs || []),
    ...(lineupAway?.starters || []),
    ...(lineupAway?.subs || []),
  ];
  return pool
    .filter(isManOfMatch)
    .map((p) => String(p?.playerInfo?.id ?? p?.id))
    .filter(Boolean);
}

/** The backend's single source of truth for match ratings is
 *  content.playerStats — an object keyed by player id, each entry
 *  carrying a "top_stats" block with a "FotMob rating" value. */
function extractPlayerStatRating(entry) {
  const topStats = (entry?.stats || []).find((s) => s?.key === "top_stats");
  const raw = topStats?.stats?.["FotMob rating"]?.stat?.value;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Flat { [playerId]: rating } map built from content.playerStats. */
function mapPlayerRatings(playerStats) {
  const out = {};
  if (!playerStats || typeof playerStats !== "object") return out;
  Object.keys(playerStats).forEach((key) => {
    const entry = playerStats[key];
    const id = entry?.id ?? key;
    const rating = extractPlayerStatRating(entry);
    if (rating != null) out[String(id)] = rating;
  });
  return out;
}

/** { [playerId]: shirtNumber } built from content.playerStats — the lineup
 *  arrays themselves often omit shirt numbers while playerStats carries
 *  them for every squad member (starters, used subs and bench alike). */
function buildShirtNumberLookup(playerStats) {
  const out = {};
  if (!playerStats || typeof playerStats !== "object") return out;
  Object.keys(playerStats).forEach((key) => {
    const entry = playerStats[key];
    const id = entry?.id ?? key;
    const num = Number(entry?.shirtNumber);
    if (id != null && Number.isFinite(num) && num > 0) out[String(id)] = num;
  });
  return out;
}

// ─── Substitutions ─────────────────────────────────────────────────
// Backend sources, in either of two shapes:
//   matchFacts: { type: "Substitution", time, swap: [ {id,name} (in), {id,name} (out) ] }
//   incidents:  { type: "substitution", isHome, playerIn/playerOut or player/assistPlayer }
// Team attribution is done by matching player ids against each lineup's
// starters/bench pools — the matchFacts variant carries no isHome flag.

function collectSubstitutionEvents(content, lineupHome, lineupAway, shirtLookup) {
  const events = [];
  if (!lineupHome && !lineupAway) return events;

  const sideOf = new Map();      // playerId -> "home" | "away"
  const starterOf = new Map();   // playerId -> true when in a starting XI
  const nameOf = new Map();      // playerId -> full name (fallback for swap entries)
  const register = (side, players, isStarter) => {
    (players || []).forEach((p) => {
      const id = p?.playerInfo?.id ?? p?.id;
      if (id == null) return;
      const key = String(id);
      if (!sideOf.has(key)) sideOf.set(key, side);
      if (isStarter) starterOf.set(key, true);
      const nm = p?.playerInfo?.name || p?.name;
      if (nm && !nameOf.has(key)) nameOf.set(key, nm);
    });
  };
  register("home", lineupHome?.starters, true);
  register("home", lineupHome?.subs, false);
  register("away", lineupAway?.starters, true);
  register("away", lineupAway?.subs, false);

  const raws = [];
  if (Array.isArray(content?.matchFacts?.events?.events)) raws.push(...content.matchFacts.events.events);
  if (Array.isArray(content?.incidents?.incidents)) raws.push(...content.incidents.incidents);

  const seen = new Set();
  raws.forEach((e) => {
    if (!e || typeof e !== "object") return;
    const t = String(e.type || e.incidentType || "");
    if (!/substitution/i.test(t)) return;

    let first = null;   // presumed player coming ON
    let second = null;  // presumed player going OFF
    if (Array.isArray(e.swap) && e.swap.length >= 2) {
      first = e.swap[0];
      second = e.swap[1];
    } else {
      first = e.playerIn || e.assistPlayer || null;
      second = e.playerOut || e.player || null;
    }
    if (!first && !second) return;

    const normRef = (pl) => {
      if (!pl || typeof pl !== "object") return null;
      const id = pl.id ?? pl.playerId ?? null;
      if (id == null) return null;
      return { id, name: pl.name || pl.fullName || nameOf.get(String(id)) || null };
    };
    let inPlayer = normRef(first);
    let outPlayer = normRef(second);

    let team = (outPlayer && sideOf.get(String(outPlayer.id))) || (inPlayer && sideOf.get(String(inPlayer.id)));
    if (!team && typeof e.isHome === "boolean") team = e.isHome ? "home" : "away";
    if (!team) return; // cannot attribute this substitution to either side

    // Orientation check: the player going OFF must be a starter (or at least
    // the player coming ON must NOT be a starter). Some feeds invert swap.
    if (inPlayer && outPlayer) {
      const inIsStarter = starterOf.has(String(inPlayer.id));
      const outIsStarter = starterOf.has(String(outPlayer.id));
      if (inIsStarter && !outIsStarter) {
        const tmp = inPlayer; inPlayer = outPlayer; outPlayer = tmp;
      }
    }

    const minute = buildMinute(e);
    const dedupeKey = `${team}-${inPlayer?.id ?? "?"}-${outPlayer?.id ?? "?"}-${e.time ?? "?"}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    const decorate = (pl) => {
      if (!pl) return null;
      return {
        id: pl.id,
        name: pl.name ?? null,
        surname: toSurname(pl.name) || null,
        num: shirtLookup?.[String(pl.id)] ?? null,
      };
    };

    events.push({
      team,
      minute,
      sortMinute: (e.time ?? 0) + (e.overloadTime ? e.overloadTime / 100 : 0),
      in: decorate(inPlayer),
      out: decorate(outPlayer),
    });
  });

  return events.sort((a, b) => (a.sortMinute ?? 0) - (b.sortMinute ?? 0));
}

// ─── Minute formatting ────────────────────────────────────────────

function hasOverloadStr(str) {
  return !!str && str !== false && str !== "false";
}

function buildMinute(g) {
  const base = g?.time;
  if (base == null) return "";
  const str = g?.overloadTimeStr;
  if (hasOverloadStr(str)) return `${base}${str}'`;
  const ot = g?.overloadTime;
  if (ot != null && ot > 0) return `${base}+${ot}'`;
  return `${base}'`;
}

// ─── Goal events ──────────────────────────────────────────────────

function collectGoalEvents(goalsBlock, isHome) {
  const events = [];
  (goalsBlock || []).forEach((byPlayer) => {
    if (!byPlayer || typeof byPlayer !== "object") return;
    Object.values(byPlayer).forEach((arr) => {
      (arr || []).forEach((g) => {
        if (!g || typeof g !== "object" || !g.time) return;
        const parts = [];
        if (g.goalDescription) parts.push(g.goalDescription);
        if (g.assistInput) parts.push(`assist by ${g.assistInput}`);
        let type = "goal";
        if (g.ownGoal === true) {
          type = "own-goal";
        } else if (g.isPenaltyShootoutEvent) {
          type = "penalty-goal";
        } else if ((g.goalDescriptionKey || "").includes("penalty")) {
          type = "penalty-goal";
        }
        events.push({
          sortMinute: g.time + (g.overloadTime ? g.overloadTime / 100 : 0),
          minute: buildMinute(g),
          type,
          team: isHome ? "home" : "away",
          player: g.nameStr || g.player?.name || g.fullName || g.lastName || null,
          assist: g.assistInput || null,
          text: parts.length ? `Goal — ${parts.join(", ")}` : "Goal",
        });
      });
    });
  });
  return events;
}

// ─── Red card events ──────────────────────────────────────────────

function collectRedCardEvents(cardsBlock, isHome) {
  const events = [];
  (cardsBlock || []).forEach((card) => {
    if (!card || typeof card !== "object" || !card.time) return;
    events.push({
      sortMinute: card.time + (card.overloadTime ? card.overloadTime / 100 : 0),
      minute: buildMinute(card),
      type: "red",
      team: isHome ? "home" : "away",
      player: card.nameStr || card.player?.name || card.fullName || card.lastName || null,
      text: "Red Card",
    });
  });
  return events;
}

// ─── Cards / substitutions / VAR / periods from matchFacts.events.events ──
// Newer payloads deliver these ONLY here (no `content.incidents`), keyed by
// player name (cards) or player ids (swap). Goals and the header red cards are
// already collected elsewhere, so they are skipped to avoid duplicates.

const foldName = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function collectFactEvents(rawEvents, lineupHome, lineupAway) {
  if (!Array.isArray(rawEvents)) return [];
  const byId = new Map();
  const byName = [];
  [["home", lineupHome], ["away", lineupAway]].forEach(([side, lineup]) => {
    [...(lineup?.starters || []), ...(lineup?.subs || [])].forEach((p) => {
      const info = p?.playerInfo || p;
      const id = info?.id ?? p?.id;
      if (id != null) byId.set(String(id), side);
      const name = foldName(info?.name);
      if (name) byName.push({ side, name, last: name.split(/\s+/).pop() });
    });
  });
  const sideOfName = (full, last) => {
    const n = foldName(full);
    const l = foldName(last) || n.split(/\s+/).pop();
    const hit = byName.find((x) => x.name === n) || byName.find((x) => x.last === l);
    return hit?.side || null;
  };

  const out = [];
  rawEvents.forEach((e) => {
    if (!e || e.time == null) return;
    const type = String(e.type || "");
    const base = { sortMinute: e.time + (e.overloadTime ? e.overloadTime / 100 : 0), minute: buildMinute(e) };

    if (/^card$/i.test(type)) {
      const red = /red/i.test(String(e.card || ""));
      const side = sideOfName(e.fullName, e.lastName);
      if (!side) return;
      out.push({ ...base, type: red ? "red" : "yellow", team: side, player: e.fullName || e.lastName || null, text: red ? "Red Card" : "Yellow Card" });
    } else if (/^substitution$/i.test(type)) {
      if (!Array.isArray(e.swap) || e.swap.length < 2) return;
      const [on, off] = e.swap;
      const side = byId.get(String(off?.id)) || byId.get(String(on?.id));
      if (!side) return;
      out.push({ ...base, type: "sub", team: side, player: off?.name || null, playerIn: on?.name || null, playerOut: off?.name || null, text: on?.name ? `In: ${on.name}` : "Substitution" });
    } else if (/^var/i.test(type)) {
      out.push({ ...base, type: "var", team: null, player: null, text: e.text || e.reason || "VAR" });
    } else if (/^half$/i.test(type)) {
      const t = e.time;
      out.push({ ...base, sortMinute: t + 0.999, type: t === 45 ? "half" : t === 90 ? "full-time" : "period", team: null, player: null, text: t === 45 ? "HT" : t === 90 ? "FT" : t === 105 ? "ET 1" : t === 120 ? "ET" : "" });
    }
  });
  return out;
}

// ─── Coach events ─────────────────────────────────────────────────

function collectCoachEvents(lineupTeam, isHome) {
  const events = [];
  const coachEvents = lineupTeam?.coach?.performance?.events || [];
  coachEvents.forEach((ev) => {
    if (!ev || !ev.time) return;
    const t = ev.type;
    let type = "other";
    let text = ev.text || "Event";
    if (t === "yellowCard") { type = "yellow"; text = "Yellow Card (Coach)"; }
    else if (t === "redCard") { type = "red"; text = "Red Card (Coach)"; }
    events.push({
      sortMinute: ev.time, minute: `${ev.time}'`, type,
      team: isHome ? "home" : "away",
      player: lineupTeam?.coach?.name || "Coach", text,
    });
  });
  return events;
}

// ─── Incidents ────────────────────────────────────────────────────

function collectIncidentsEvents(incidentsRoot) {
  const incidents = incidentsRoot?.incidents;
  if (!Array.isArray(incidents)) return [];
  return incidents.map((inc) => {
    if (!inc || !inc.time) return null;
    const t = inc.type || inc.incidentType || "";
    let type = "other";
    let text = inc.text || inc.reason || "";
    let playerIn = null;
    let playerOut = null;
    if (t === "goal" || t === "Goal") { type = inc.ownGoal ? "own-goal" : "goal"; text = "Goal"; }
    else if (t === "yellowCard") { type = "yellow"; text = "Yellow Card"; }
    else if (t === "redCard") { type = "red"; text = "Red Card"; }
    else if (t === "substitution" || t === "Substitution") {
      type = "sub";
      playerOut = inc.player?.name || inc.playerOut?.name || null;
      playerIn = inc.assistPlayer?.name || inc.playerIn?.name || null;
      text = playerIn ? `In: ${playerIn}` : "Substitution";
    } else if (t === "varReview" || t === "VAR") { type = "var"; text = inc.reason || "VAR Review"; }
    else if (t === "injury" || t === "Injury") { type = "injury"; text = inc.reason || "Injury"; }
    else if (t === "period" || t === "Period") { type = "period"; text = inc.text || inc.reason || ""; }
    else if (t === "penaltyMiss" || t === "MissedPenalty") { type = "penalty-miss"; text = "Penalty Missed"; }
    else if (t === "penaltyGoal" || t === "PenaltyGoal") { type = "penalty-goal"; text = "Penalty Goal"; }
    const base = inc.time;
    const str = inc.overloadTimeStr;
    let minute = `${base}'`;
    if (hasOverloadStr(str)) minute = `${base}${str}'`;
    else if (inc.overloadTime != null && inc.overloadTime > 0) minute = `${base}+${inc.overloadTime}'`;
    return { sortMinute: base + (inc.overloadTime ? inc.overloadTime / 100 : 0), minute, type, team: inc.isHome ? "home" : "away", player: inc.player?.name || null, playerIn, playerOut, text };
  }).filter(Boolean);
}

// ─── H2H mapping ──────────────────────────────────────────────────

function parseScoreStr(scoreStr) {
  if (!scoreStr || typeof scoreStr !== "string") return [null, null];
  const parts = scoreStr.split(/\s*[-\u2013]\s*/);
  if (parts.length !== 2) return [null, null];
  const h = parseInt(parts[0], 10);
  const a = parseInt(parts[1], 10);
  return [Number.isNaN(h) ? null : h, Number.isNaN(a) ? null : a];
}

function mapH2H(h2hRoot, currentHomeId, currentAwayId, general) {
  const matches = h2hRoot?.matches;
  if (!Array.isArray(matches) || !matches.length) return null;

  const summaryArr = Array.isArray(h2hRoot?.summary) ? h2hRoot.summary : [];
  const backendHomeWins = summaryArr[0] ?? 0;
  const backendDraws = summaryArr[1] ?? 0;
  const backendAwayWins = summaryArr[2] ?? 0;

  // Build name lookup from general (for H2H matches that only have team IDs)
  const teamNameLookup = {};
  const gHome = general?.homeTeam || {};
  const gAway = general?.awayTeam || {};
  if (gHome.id) teamNameLookup[String(gHome.id)] = gHome.name || "";
  if (gAway.id) teamNameLookup[String(gAway.id)] = gAway.name || "";

  const sorted = [...matches].sort((a, b) => {
    const da = unwrapDate(a?.time?.utcTime?.$date || a?.time?.utcTime) || 0;
    const db = unwrapDate(b?.time?.utcTime?.$date || b?.time?.utcTime) || 0;
    const daMs = typeof da === "string" ? new Date(da).getTime() : da;
    const dbMs = typeof db === "string" ? new Date(db).getTime() : db;
    return dbMs - daMs;
  });

  const mapped = sorted.map((m) => {
    const isFinished = m?.status?.finished === true;
    const scoreStr = m?.status?.scoreStr || null;
    const [homeScore, awayScore] = parseScoreStr(scoreStr);
    const homeId = m?.home?.id;
    const awayId = m?.away?.id;
    const homeName = m?.home?.name || teamNameLookup[String(homeId)] || "";
    const awayName = m?.away?.name || teamNameLookup[String(awayId)] || "";
    let result = null;
    if (isFinished && homeScore != null && awayScore != null) {
      if (homeScore > awayScore) result = m?.home?.id === currentHomeId ? "home" : "away";
      else if (homeScore < awayScore) result = m?.away?.id === currentHomeId ? "home" : "away";
      else result = "draw";
    }
    const rawDate = m?.time?.utcTime?.$date || m?.time?.utcTime;
    return {
      home: { id: homeId, name: homeName },
      away: { id: awayId, name: awayName },
      league: m?.league?.name || null,
      leagueId: m?.league?.id || null,
      date: unwrapDate(rawDate),
      finished: isFinished, scoreStr, homeScore, awayScore, result,
    };
  });

  const finished = mapped.filter((m) => m.finished && m.homeScore != null);
  let homeWins = 0, awayWins = 0, draws = 0;
  let homeGoals = 0, awayGoals = 0;
  let biggestHomeWin = null, biggestAwayWin = null, biggestDraw = null;

  finished.forEach((m) => {
    const hs = m.homeScore; const as = m.awayScore;
    if (m.result === "home") homeWins++;
    else if (m.result === "away") awayWins++;
    else draws++;
    if (m.home.id === currentHomeId) { homeGoals += hs; awayGoals += as; }
    else { homeGoals += as; awayGoals += hs; }
    const margin = Math.abs(hs - as);
    if (m.result === "home") {
      if (!biggestHomeWin || margin > biggestHomeWin.margin) biggestHomeWin = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name };
    } else if (m.result === "away") {
      if (!biggestAwayWin || margin > biggestAwayWin.margin) biggestAwayWin = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name };
    } else {
      if (!biggestDraw || margin > biggestDraw.margin || (margin === 0 && hs > (biggestDraw?.homeScore ?? 0))) biggestDraw = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name };
    }
  });

  const useBackendSummary = summaryArr.length === 3;
  const totalMatches = mapped.length;
  const totalFinished = finished.length;
  const avgGoals = totalFinished > 0 ? ((homeGoals + awayGoals) / totalFinished).toFixed(1) : "0.0";
  const lastMeeting = sorted[0] ? unwrapDate(sorted[0]?.time?.utcTime?.$date || sorted[0]?.time?.utcTime) : null;

  const formStrip = mapped.filter((m) => m.finished && m.result).map((m) => m.result);
  let longestHomeStreak = 0, longestAwayStreak = 0, currentStreak = 0, streakTeam = null;
  formStrip.forEach((r) => {
    if (r === streakTeam && r !== "draw") currentStreak++;
    else { currentStreak = 1; streakTeam = r; }
    if (r === "home") longestHomeStreak = Math.max(longestHomeStreak, currentStreak);
    else if (r === "away") longestAwayStreak = Math.max(longestAwayStreak, currentStreak);
  });

  const biggestVictory = [biggestHomeWin, biggestAwayWin].filter(Boolean).sort((a, b) => b.margin - a.margin)[0] || null;

  return {
    matches: mapped, stats: {
      totalMatches, homeWins: useBackendSummary ? backendHomeWins : homeWins,
      awayWins: useBackendSummary ? backendAwayWins : awayWins,
      draws: useBackendSummary ? backendDraws : draws,
      homeGoals, awayGoals, avgGoals, biggestVictory,
      longestHomeWinStreak: longestHomeStreak, longestAwayWinStreak: longestAwayStreak,
      lastMeetingDate: lastMeeting,
    }, formStrip, hasScores: finished.length > 0, lastMatch: mapped[0] || null,
  };
}

// ─── Stats ────────────────────────────────────────────────────────

function extractStatValue(v) {
  if (v === null || v === undefined) return 0;
  if (typeof v === "object" && !Array.isArray(v)) {
    const n = Number(v?.value ?? 0);
    return Number.isNaN(n) ? 0 : n;
  }
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

function flattenStats(statsRoot) {
  if (!statsRoot || typeof statsRoot !== "object") return [];
  const groups = statsRoot?.Periods?.All?.stats || [];
  const seen = new Set();
  const rows = [];
  groups.forEach((group) => {
    (group?.stats || []).forEach((s) => {
      if (seen.has(s?.key) || !Array.isArray(s?.stats) || s.stats.length < 2) return;
      seen.add(s.key);
      const home = extractStatValue(s.stats[0]);
      const away = extractStatValue(s.stats[1]);
      let format;
      if (s?.format === "double") format = "decimal";
      else if (/possession/i.test(s?.title || "")) format = "percentage";
      rows.push({ title: s?.title, key: s?.key, home, away, format });
    });
  });
  return rows;
}

// ─── Facts ──────────────────────────────────────────────────────

function fact(kind, title, value, description = null) {
  if (value === null || value === undefined || value === "") return null;
  return { id: `${kind}-${title}`, kind, title, value: String(value), description: description || null };
}

function humanizeType(type) {
  if (!type) return "Event";
  return type.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}

function kindForStatKey(key) {
  const k = (key || "").toLowerCase();
  if (k.includes("posses")) return "possession";
  if (k.includes("expected_goals")) return "xg";
  if (k.includes("shotsontarget")) return "shotsOnTarget";
  if (k.includes("shot")) return "shots";
  if (k.includes("corner")) return "corners";
  if (k.includes("foul")) return "fouls";
  if (k.includes("long_ball")) return "longBalls";
  if (k.includes("cross")) return "crosses";
  if (k.includes("clearance")) return "clearances";
  if (k.includes("keeper_save") || k.includes("save")) return "saves";
  if (k.includes("pass")) return "passAccuracy";
  if (k.includes("offside")) return "offsides";
  return "default";
}

function formatStatPair(row) {
  const h = safeStat(row?.home, row?.format);
  const a = safeStat(row?.away, row?.format);
  return `${h} \u2013 ${a}`;
}

function kindForFactEvent(e) {
  const t = (e?.type || "").toLowerCase();
  if (t.includes("card")) return (e?.card || "").toLowerCase() === "red" ? "redCard" : "yellowCard";
  if (t.includes("sub")) return "substitution";
  if (t.includes("shootout")) return "shootout";
  if (t.includes("missedpenalty") || (t.includes("penalty") && t.includes("miss"))) return "penaltyMiss";
  if (t.includes("goal")) {
    if (e?.ownGoal) return "ownGoal";
    if (/penalty/i.test(e?.goalDescription || "")) return "penaltyGoal";
    return "goal";
  }
  if (t.includes("var")) return "var";
  if (t.includes("injury")) return "injury";
  if (t.includes("added") && t.includes("time")) return "addedTime";
  if (t === "half") return "half";
  return "default";
}

function describeFactEvent(e) {
  const parts = [];
  if (e?.card) parts.push(`${e.card} Card`);
  if (e?.fullName) parts.push(e.fullName);
  if (Array.isArray(e?.swap) && e.swap.length === 2 && e.swap[0]?.name && e.swap[1]?.name) {
    parts.push(`${e.swap[0].name} \u2192 ${e.swap[1].name}`);
  }
  if (e?.goalDescription) parts.push(e.goalDescription);
  if (e?.minutesAddedStr) parts.push(e.minutesAddedStr);
  if (!parts.length) parts.push(humanizeType(e?.type));
  return parts.join(" \u00b7 ");
}

function periodLabel(time) {
  if (time === 45) return "Half Time";
  if (time === 90) return "Full Time";
  if (time === 105) return "End of Extra Time (1st Half)";
  if (time === 120) return "End of Extra Time";
  return "Period End";
}

function buildFactMinute(e) {
  if (e?.time == null) return "";
  const str = e?.overloadTimeStr;
  if (hasOverloadStr(str)) return `${e.time}${str}'`;
  if (e?.overloadTime != null && e.overloadTime > 0) return `${e.time}+${e.overloadTime}'`;
  return `${e.time}'`;
}

function buildFactFeedItem(e, i) {
  const kind = kindForFactEvent(e);
  let title = humanizeType(e?.type);
  let value = describeFactEvent(e);
  if (kind === "half") { title = "Period"; value = periodLabel(e?.time); }
  else if (e?.type === "PenaltyShootout") { title = "Penalty Shootout"; value = `${e?.homeScore ?? "\u2013"} - ${e?.awayScore ?? "\u2013"}`; }
  return {
    id: `fact-evt-${e?.eventId ?? e?.type ?? "evt"}-${e?.time ?? i}-${i}`,
    kind, title, value, minute: buildFactMinute(e),
    sortMinute: (e?.time ?? 0) + (e?.overloadTime ? e.overloadTime / 100 : 0) + i / 1000,
  };
}

function findCaptain(team) {
  const pool = [...(team?.starters || []), ...(team?.subs || [])];
  const c = pool.find((p) => {
    if (p?.isCaptain || p?.captain) return true;
    if (p?.playerInfo?.isCaptain || p?.playerInfo?.captain) return true;
    return false;
  });
  return c?.playerInfo?.name || c?.name || null;
}

function findPlayerOfMatch(d, lineupHome, lineupAway) {
  const direct = d?.content?.matchFacts?.playerOfTheMatch || d?.content?.playerOfTheMatch;
  if (direct) return (typeof direct === "string" ? direct : direct?.name) || null;
  const pool = [
    ...(lineupHome?.starters || []), ...(lineupHome?.subs || []),
    ...(lineupAway?.starters || []), ...(lineupAway?.subs || []),
  ];
  const p = pool.find((pl) =>
    pl?.isManOfTheMatch || pl?.manOfTheMatch || pl?.potm ||
    pl?.playerInfo?.isManOfTheMatch || pl?.playerInfo?.manOfTheMatch || pl?.playerInfo?.potm,
  );
  return p?.playerInfo?.name || p?.name || null;
}

function buildFacts(d, ctx) {
  const { flatStats, lineupHome, lineupAway } = ctx;
  const general = d?.general || {};
  const header = d?.header || {};
  const status = header?.status || {};
  const groups = [];

  const matchInfo = [];
  const venue = general?.venue;
  if (venue) matchInfo.push(fact("venue", "Venue", typeof venue === "string" ? venue : venue?.name, venue?.city || null));
  const referee = general?.referee;
  if (referee) matchInfo.push(fact("referee", "Referee", typeof referee === "string" ? referee : referee?.name, referee?.countryName || null));
  if (general?.attendance != null) matchInfo.push(fact("attendance", "Attendance", Number(general.attendance).toLocaleString()));
  if (general?.leagueName) matchInfo.push(fact("competition", "Competition", general.leagueName));
  const round = general?.leagueRoundName || general?.matchRound;
  if (round) matchInfo.push(fact("round", "Round", round));
  const kickoffRaw = general?.matchTimeUTCDate?.$date || general?.matchTimeUTCDate;
  const kickoffIso = unwrapDate(kickoffRaw);
  if (kickoffIso) matchInfo.push(fact("kickoff", "Kick-off", formatKickoffFull(kickoffIso)));
  const matchInfoFacts = matchInfo.filter(Boolean);
  const matchInfoGroup = matchInfoFacts.length ? { name: "Match Information", items: matchInfoFacts } : null;

  const weather = general?.weather || d?.content?.weather;
  const conditions = [];
  if (weather) {
    const weatherLabel = typeof weather === "string" ? weather : weather?.description || weather?.main;
    conditions.push(fact("weather", "Weather", weatherLabel));
    const temp = weather?.temperature ?? weather?.temp;
    if (temp != null) conditions.push(fact("temperature", "Temperature", `${temp}\u00b0C`));
    const wind = weather?.wind ?? weather?.windSpeed;
    if (wind != null) conditions.push(fact("wind", "Wind", `${wind} km/h`));
  }
  const conditionFacts = conditions.filter(Boolean);
  if (conditionFacts.length) groups.push({ name: "Conditions", items: conditionFacts });

  const rawEvents = d?.content?.matchFacts?.events?.events;
  const eventsArr = Array.isArray(rawEvents)
    ? rawEvents.filter((e) => e && e.time != null && (e.type || "").toLowerCase() !== "comment")
    : [];
  const liveMatchFacts = [];
  const lastAdded = [...eventsArr].reverse().find((e) => /added.?time/i.test(e?.type || ""));
  if (lastAdded) {
    liveMatchFacts.push(fact("addedTime", "Added Time",
      lastAdded.minutesAddedStr || (lastAdded.minutesAddedInput != null ? `+${lastAdded.minutesAddedInput} min` : null),
    ));
  }
  const varEvent = [...eventsArr].reverse().find((e) => /var/i.test(e?.type || ""));
  if (varEvent) liveMatchFacts.push(fact("var", "VAR Review", varEvent.text || varEvent.reason || humanizeType(varEvent.type)));
  const lastEvent = eventsArr[eventsArr.length - 1];
  if (lastEvent && status?.started && !status?.cancelled) {
    liveMatchFacts.push(fact("lastEvent", "Last Event", describeFactEvent(lastEvent), buildFactMinute(lastEvent)));
  }
  const liveStatKeys = ["BallPossesion", "DangerousAttack", "Pressure", "Momentum", "BallInPlay", "PossessionPhase"];
  liveStatKeys.forEach((key) => {
    const row = (flatStats || []).find((s) => s.key === key);
    if (row) liveMatchFacts.push(fact(kindForStatKey(key), row.title, formatStatPair(row)));
  });

  const wantedStatKeys = ["BallPossesion", "expected_goals", "total_shots", "ShotsOnTarget", "corners", "fouls", "accurate_passes", "Offsides", "long_balls_accurate", "accurate_crosses", "clearances", "keeper_saves"];
  const statFacts = wantedStatKeys.map((key) => {
    const row = (flatStats || []).find((s) => s.key === key);
    if (!row) return null;
    return fact(kindForStatKey(key), row.title, formatStatPair(row));
  }).filter(Boolean);
  if (statFacts.length) groups.push({ name: "Statistics", items: statFacts });

  const teamInfo = [];
  if (lineupHome?.formation || lineupAway?.formation) {
    teamInfo.push(fact("formation", "Formation", [lineupHome?.formation, lineupAway?.formation].filter(Boolean).join("  vs  ")));
  }
  if (lineupHome?.coach?.name || lineupAway?.coach?.name) {
    teamInfo.push(fact("coach", "Coach", [lineupHome?.coach?.name, lineupAway?.coach?.name].filter(Boolean).join(" \u00b7 ")));
  }
  const captain = findCaptain(lineupHome) || findCaptain(lineupAway);
  if (captain) teamInfo.push(fact("captain", "Captain", captain));
  const potm = findPlayerOfMatch(d, lineupHome, lineupAway);
  if (potm) teamInfo.push(fact("potm", "Player of the Match", potm));
  const teamInfoFacts = teamInfo.filter(Boolean);
  if (teamInfoFacts.length) groups.push({ name: "Team Information", items: teamInfoFacts });

  const shootoutEvents = d?.content?.matchFacts?.events?.penaltyShootoutEvents;
  const feedSource = [
    ...eventsArr,
    ...(Array.isArray(shootoutEvents) ? shootoutEvents.filter((e) => e && e.time != null && (e.type || "").toLowerCase() !== "comment") : []),
  ];
  const eventFeed = feedSource.map((e, i) => buildFactFeedItem(e, i)).sort((a, b) => b.sortMinute - a.sortMinute);

  return { matchInfo: matchInfoGroup, groups, liveMatch: liveMatchFacts.filter(Boolean), eventFeed };
}

// ─── Main mapper ──────────────────────────────────────────────────

export function mapMatchDetail(raw) {
  const d = raw?.MatchDetailData || raw;
  if (!d) return null;

  const { content, general, header } = d;

  // ── Resolve teams (merge header.teams + general.homeTeam/awayTeam + lineup names) ──
  const headerTeams = Array.isArray(header?.teams) ? header.teams : [];
  const gHome = general?.homeTeam || {};
  const gAway = general?.awayTeam || {};
  const hHome = headerTeams[0] || {};
  const hAway = headerTeams[1] || {};

  // Team name priority: header.teams > general > matchName parse > content.lineup
  let gHomeName = gHome.name || null;
  let gAwayName = gAway.name || null;
  if (!gHomeName || !gAwayName) {
    const parsed = parseTeamNamesFromMatchName(general?.matchName);
    if (parsed.home && !gHomeName) gHomeName = parsed.home;
    if (parsed.away && !gAwayName) gAwayName = parsed.away;
  }
  // Fourth fallback: content.lineup team names (present in Format C minimal data)
  const lineupHomeTeam = content?.lineup?.homeTeam || {};
  const lineupAwayTeam = content?.lineup?.awayTeam || {};
  if (!gHomeName) gHomeName = lineupHomeTeam.name || null;
  if (!gAwayName) gAwayName = lineupAwayTeam.name || null;

  const homeTeam = {
    id: hHome.id ?? gHome.id ?? null,
    name: hHome.name || gHomeName || "Home",
    nameFa: hHome.nameFa ?? gHome.nameFa ?? null,
    score: hHome.score ?? gHome.score ?? null,
    fifaRank: hHome.fifaRank ?? gHome.fifaRank ?? null,
    imageUrl: hHome.imageUrl || gHome.teamLogo || gHome.imageUrl || null,
    country: hHome.country || gHome.country || null,
  };
  const awayTeam = {
    id: hAway.id ?? gAway.id ?? null,
    name: hAway.name || gAwayName || "Away",
    nameFa: hAway.nameFa ?? gAway.nameFa ?? null,
    score: hAway.score ?? gAway.score ?? null,
    fifaRank: hAway.fifaRank ?? gAway.fifaRank ?? null,
    imageUrl: hAway.imageUrl || gAway.teamLogo || gAway.imageUrl || null,
    country: hAway.country || gAway.country || null,
  };

  const homeName = homeTeam.name;
  const awayName = awayTeam.name;
  const homeId = homeTeam.id;
  const awayId = awayTeam.id;

  // ── Resolve status ──
  const headerStatus = header?.status;
  let status;
  if (headerStatus && (headerStatus.started != null || headerStatus.finished != null)) {
    status = headerStatus;
  } else {
    status = {
      started: !!general?.started, finished: !!general?.finished,
      cancelled: false,
      reason: general?.finished ? { short: "FT", long: "Full Time" } : null,
      liveTime: null, matchTime: null,
    };
  }
  const isLive = !!status.started && !status.finished;

  // ── Events ──
  const goalEvents = [
    ...collectGoalEvents(header?.events?.homeTeamGoals, true),
    ...collectGoalEvents(header?.events?.awayTeamGoals, false),
  ];
  const redCardEvents = [
    ...collectRedCardEvents(header?.events?.homeTeamRedCards, true),
    ...collectRedCardEvents(header?.events?.awayTeamRedCards, false),
  ];

  const lineupHome = content?.lineup?.homeTeam;
  const lineupAway = content?.lineup?.awayTeam;
  const coachEvents = [...collectCoachEvents(lineupHome, true), ...collectCoachEvents(lineupAway, false)];
  const incidentEvents = collectIncidentsEvents(content?.incidents);

  const incidentKeys = new Set(incidentEvents.map((e) => `${e.type}-${e.sortMinute}-${e.player}`));
  const filteredIncidents = incidentEvents.filter((e) => {
    if ((e.type === "goal" || e.type === "own-goal" || e.type === "penalty-goal" || e.type === "red") &&
      goalEvents.concat(redCardEvents).some((h) => h.type === e.type && h.sortMinute === e.sortMinute && h.player === e.player)) {
      return false;
    }
    return true;
  });

  // Merge cards / subs / VAR / periods from matchFacts, dropping anything already present.
  const known = [...goalEvents, ...redCardEvents, ...filteredIncidents];
  const evKey = (e) => `${e.type}|${Math.floor(e.sortMinute ?? 0)}|${e.team ?? ""}|${e.type === "red" ? "" : foldName(e.type === "sub" ? e.playerIn || e.player : e.player)}`;
  const knownKeys = new Set(known.map(evKey));
  const factEvents = collectFactEvents(content?.matchFacts?.events?.events, lineupHome, lineupAway).filter((e) => {
    const k = evKey(e);
    if (knownKeys.has(k)) return false;
    knownKeys.add(k);
    return true;
  });

  const allEvents = [...goalEvents, ...redCardEvents, ...coachEvents, ...filteredIncidents, ...factEvents].sort((a, b) => (a.sortMinute ?? 0) - (b.sortMinute ?? 0));

  const homeGoalScorers = goalEvents.filter((e) => e.team === "home").map((e) => ({ player: toSurname(e.player), minute: e.minute, type: e.type }));
  const awayGoalScorers = goalEvents.filter((e) => e.team === "away").map((e) => ({ player: toSurname(e.player), minute: e.minute, type: e.type }));
  const homeRedCards = allEvents.filter((e) => e.type === "red" && e.team === "home").length;
  const awayRedCards = allEvents.filter((e) => e.type === "red" && e.team === "away").length;

  // ── Build player lookup from matchFacts events (for bare {id} players) ──
  const rawMatchEvents = content?.matchFacts?.events?.events;
  const playerLookup = buildPlayerLookupFromEvents(rawMatchEvents);

  // ── Shirt numbers (lineup payloads often omit them; playerStats has all) ──
  const shirtLookup = buildShirtNumberLookup(content?.playerStats);

  // ── Substitutions (who came on / went off, and when) ──
  const substitutionEvents = collectSubstitutionEvents(content, lineupHome, lineupAway, shirtLookup);
  const homeSubsUsed = substitutionEvents.filter((e) => e.team === "home");
  const awaySubsUsed = substitutionEvents.filter((e) => e.team === "away");

  // ── Lineups ──
  const hasLineups = !!(lineupHome?.starters?.length && lineupAway?.starters?.length);

  // ── Status string ──
  let statusShort = "";
  const isCancelled = !!status?.cancelled;
  if (isCancelled) statusShort = "Cancelled";
  else if (status?.finished) statusShort = status?.reason?.short || "FT";
  else if (isLive) {
    const reasonShort = status?.reason?.short ?? "";
    const liveTimeShort = status?.liveTime?.short ?? "";
    const matchTime = status?.matchTime ?? "";
    if (reasonShort && !/\d/.test(reasonShort)) statusShort = reasonShort;
    else if (/\d/.test(liveTimeShort)) statusShort = liveTimeShort;
    else if (matchTime != null && matchTime !== "") statusShort = `${matchTime}'`;
    else if (reasonShort) statusShort = reasonShort;
    else statusShort = "LIVE";
  } else statusShort = status?.reason?.short || "";

  // ── H2H (pass resolved names so bare-ID H2H matches can look them up) ──
  const resolvedGeneral = {
    homeTeam: { id: gHome.id, name: homeName },
    awayTeam: { id: gAway.id, name: awayName },
  };
  const h2h = mapH2H(content?.h2h, homeId, awayId, resolvedGeneral);

  // ── Facts ──
  const flatStats = flattenStats(content?.stats);
  const facts = buildFacts(d, { flatStats, lineupHome, lineupAway });

  // ── Logos ──
  const homeLogo = homeTeam.imageUrl || teamLogoUrl(homeId);
  const awayLogo = awayTeam.imageUrl || teamLogoUrl(awayId);

  // ── Kickoff (unwrap $date) ──
  const kickoffRaw = general?.matchTimeUTCDate?.$date || general?.matchTimeUTCDate;
  const kickoff = unwrapDate(kickoffRaw);

  return {
    general: {
      matchId: general?.matchId,
      round: general?.leagueRoundName ?? general?.matchRound ?? null,
      leagueName: general?.leagueName ?? null,
      venue: general?.venue ?? null,
      referee: general?.referee ?? null,
      attendance: general?.attendance ?? null,
      kickoff,
    },
    header: {
      status: {
        short: statusShort, long: status?.reason?.long || null,
        finished: !!status?.finished, started: !!status?.started, cancelled: isCancelled,
      },
      home: { id: homeId, name: homeName, nameFa: homeTeam.nameFa, short: homeName, score: homeTeam.score, fifaRank: homeTeam.fifaRank, logo: homeLogo, goalScorers: homeGoalScorers, redCards: homeRedCards },
      away: { id: awayId, name: awayName, nameFa: awayTeam.nameFa, short: awayName, score: awayTeam.score, fifaRank: awayTeam.fifaRank, logo: awayLogo, goalScorers: awayGoalScorers, redCards: awayRedCards },
    },
    events: allEvents, h2h, stats: flatStats, facts,
    lineups: hasLineups
      ? {
          home: {
            formation: lineupHome?.formation,
            startXI: mapStartXI(lineupHome?.starters, playerLookup, lineupHome?.formation, shirtLookup),
            subs: mapSubs(lineupHome?.subs, playerLookup, shirtLookup),
            subsUsed: homeSubsUsed,
          },
          away: {
            formation: lineupAway?.formation,
            startXI: mapStartXI(lineupAway?.starters, playerLookup, lineupAway?.formation, shirtLookup),
            subs: mapSubs(lineupAway?.subs, playerLookup, shirtLookup),
            subsUsed: awaySubsUsed,
          },
        }
      : null,
    playerRatings: { byId: mapPlayerRatings(content?.playerStats), motmIds: buildMotmIds(lineupHome, lineupAway) },
    momentum: null, prediction: null, isLive,
  };
}

export default mapMatchDetail;
