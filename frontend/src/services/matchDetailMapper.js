// Maps the raw, deeply-nested /matches/:id backend payload into the
// flat shape the match/* components consume.
//
// Backend structure (from prompt.txt):
//   raw.MatchDetailData.header.events
//     .homeTeamGoals  — array of { lastName: [goalObj, ...], ... }
//     .awayTeamGoals  — same
//     .homeTeamRedCards — array of red-card objects (or [{}] if none)
//     .awayTeamRedCards — same
//   raw.MatchDetailData.content.h2h.matches — previous meetings
//   raw.MatchDetailData.content.lineup.{homeTeam,awayTeam}
//   raw.MatchDetailData.content.stats.Periods.All.stats[]
//   raw.MatchDetailData.general — matchId, leagueName, etc.
//   raw.MatchDetailData.header.status — started, finished, reason, liveTime
//   raw.MatchDetailData.header.teams[0,1] — name, score, id, imageUrl, fifaRank

import { safeStat, formatKickoffFull } from "@/utils/formatters";

function teamLogoUrl(teamId) {
  if (teamId == null) return null;
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}_small.png`;
}

/**
 * Extract the surname (last word) from a full name.
 * Used for scorer display in the Match Details header, and as a
 * fallback for Lineups player names when the backend doesn't supply
 * a separate lastName field.
 * "Lamine Yamal" → "Yamal", "Virgil van Dijk" → "Dijk"
 * Falls back to the full name if it's a single word.
 */
function toSurname(name) {
  if (!name) return null;
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : trimmed;
}

function positionBucket(positionId) {
  if (positionId == null) return "MF";
  if (positionId < 20) return "GK";
  if (positionId < 60) return "DF";
  if (positionId < 90) return "MF";
  return "FW";
}

function mapStartXI(starters = []) {
  return (starters || []).map((p) => {
    const vLayout = p?.verticalLayout;
    const hLayout = p?.horizontalLayout;
    const x = vLayout?.x ?? hLayout?.y ?? null;
    const y = vLayout?.y ?? hLayout?.x ?? null;
    return {
      id: p?.id ?? null,
      num: p?.shirtNumber,
      name: p?.lastName || toSurname(p?.name),
      pos: positionBucket(p?.positionId),
      x,
      y,
    };
  });
}

/** Substitutes don't need pitch coordinates, just enough to render a row
 *  and look their rating up in the playerStats-derived map by id. */
function mapSubs(subs = []) {
  return (subs || []).map((p) => ({
    id: p?.id ?? null,
    num: p?.shirtNumber,
    name: p?.lastName || toSurname(p?.name),
    pos: positionBucket(p?.positionId),
  }));
}

/** Man of the Match: check multiple common backend field paths on the
 *  lineup player object. (Ratings themselves never come from here —
 *  see mapPlayerRatings below, which reads exclusively from
 *  content.playerStats.) */
function isManOfMatch(p) {
  const wrappedRating = p?.performance?.rating;
  return !!(
    p?.isManOfTheMatch ||
    p?.manOfTheMatch ||
    p?.potm ||
    p?.performance?.isManOfTheMatch ||
    p?.performance?.manOfTheMatch ||
    p?.performance?.potm ||
    (wrappedRating && typeof wrappedRating === "object" && wrappedRating.isTop)
  );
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
    .map((p) => String(p?.id))
    .filter(Boolean);
}

/** The backend's single source of truth for match ratings is
 *  content.playerStats — an object keyed by player id, each entry
 *  carrying a "top_stats" block with a "FotMob rating" value. Ratings
 *  are never computed client-side; a player simply has no rating if
 *  this doesn't yield a finite positive number. */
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

// ─── Minute formatting ────────────────────────────────────────────
// Backend goal fields:
//   time             — number, e.g. 15, 90
//   overloadTime     — number | null, e.g. 2, null
//   overloadTimeStr  — string | false, e.g. "+2", false
//   NOTE: the backend sometimes sends the *string* "false" instead of the
//   boolean false — both must be treated as "no added-time suffix", or it
//   renders as e.g. "67false".
//
// When overloadTimeStr is truthy (not false, not "false", not null, not ""):
//   e.g. time=90, overloadTimeStr="+2"  →  "90+2'"
// When overloadTime is a positive number but no string:
//   e.g. time=90, overloadTime=2        →  "90+2'"
// Otherwise:
//   e.g. time=15                         →  "15'"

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
// header.events.homeTeamGoals / awayTeamGoals is an array of objects
// keyed by player lastName, each containing an array of goal objects.

function collectGoalEvents(goalsBlock, isHome) {
  const events = [];
  (goalsBlock || []).forEach((byPlayer) => {
    if (!byPlayer || typeof byPlayer !== "object") return;
    Object.values(byPlayer).forEach((arr) => {
      (arr || []).forEach((g) => {
        if (!g || typeof g !== "object" || !g.time) return; // skip empty {}

        const parts = [];
        if (g.goalDescription) parts.push(g.goalDescription);
        if (g.assistInput) parts.push(`assist by ${g.assistInput}`);

        // Determine goal sub-type from backend fields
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
          player: g.nameStr || g.player?.name || null,
          assist: g.assistInput || null,
          text: parts.length ? `Goal — ${parts.join(", ")}` : "Goal",
        });
      });
    });
  });
  return events;
}

// ─── Red card events ──────────────────────────────────────────────
// header.events.homeTeamRedCards / awayTeamRedCards is an array.
// May contain empty objects {} when no red cards occurred.

function collectRedCardEvents(cardsBlock, isHome) {
  const events = [];
  (cardsBlock || []).forEach((card) => {
    if (!card || typeof card !== "object" || !card.time) return; // skip empty {}
    const minute = buildMinute(card);
    events.push({
      sortMinute: card.time + (card.overloadTime ? card.overloadTime / 100 : 0),
      minute,
      type: "red",
      team: isHome ? "home" : "away",
      player: card.nameStr || card.player?.name || null,
      text: "Red Card",
    });
  });
  return events;
}

// ─── Coach yellow/red cards ────────────────────────────────────────
// Found in content.lineup.{team}.coach.performance.events[]

function collectCoachEvents(lineupTeam, isHome) {
  const events = [];
  const coachEvents = lineupTeam?.coach?.performance?.events || [];
  coachEvents.forEach((ev) => {
    if (!ev || !ev.time) return;
    const t = ev.type;
    let type = "other";
    let text = ev.text || "Event";
    if (t === "yellowCard") {
      type = "yellow";
      text = "Yellow Card (Coach)";
    } else if (t === "redCard") {
      type = "red";
      text = "Red Card (Coach)";
    }
    events.push({
      sortMinute: ev.time,
      minute: `${ev.time}'`,
      type,
      team: isHome ? "home" : "away",
      player: lineupTeam?.coach?.name || "Coach",
      text,
    });
  });
  return events;
}

// ─── Incidents (future-proof: yellow cards, substitutions, etc.) ────
// If the backend adds content.incidents.incidents[] in the future,
// this function will extract yellow cards, second yellows, substitutions,
// VAR reviews, injuries, period markers, penalty misses, etc.
//
// Expected incident shape:
//   { type: 'yellowCard'|'redCard'|'substitution'|'varReview'|...,
//     time: number, overloadTime: number|null, isHome: boolean,
//     player: { name, id },
//     assistPlayer: { name, id },   // for substitutions: playerOut
//     reason: string, text: string }

function collectIncidentsEvents(incidentsRoot) {
  const incidents = incidentsRoot?.incidents;
  if (!Array.isArray(incidents)) return [];

  return incidents
    .map((inc) => {
      if (!inc || !inc.time) return null;

      const t = inc.type || inc.incidentType || "";
      let type = "other";
      let text = inc.text || inc.reason || "";
      let playerIn = null;
      let playerOut = null;

      if (t === "goal" || t === "Goal") {
        type = inc.ownGoal ? "own-goal" : "goal";
        text = "Goal";
      } else if (t === "yellowCard") {
        type = "yellow";
        text = "Yellow Card";
      } else if (t === "redCard") {
        type = "red";
        text = "Red Card";
      } else if (t === "substitution" || t === "Substitution") {
        type = "sub";
        playerOut = inc.player?.name || inc.playerOut?.name || null;
        playerIn = inc.assistPlayer?.name || inc.playerIn?.name || null;
        text = playerIn ? `In: ${playerIn}` : "Substitution";
      } else if (t === "varReview" || t === "VAR") {
        type = "var";
        text = inc.reason || "VAR Review";
      } else if (t === "injury" || t === "Injury") {
        type = "injury";
        text = inc.reason || "Injury";
      } else if (t === "period" || t === "Period") {
        type = "period";
        text = inc.text || inc.reason || "";
      } else if (t === "penaltyMiss" || t === "MissedPenalty") {
        type = "penalty-miss";
        text = "Penalty Missed";
      } else if (t === "penaltyGoal" || t === "PenaltyGoal") {
        type = "penalty-goal";
        text = "Penalty Goal";
      }

      const base = inc.time;
      const str = inc.overloadTimeStr;
      let minute = `${base}'`;
      if (hasOverloadStr(str)) minute = `${base}${str}'`;
      else if (inc.overloadTime != null && inc.overloadTime > 0)
        minute = `${base}+${inc.overloadTime}'`;

      return {
        sortMinute: base + (inc.overloadTime ? inc.overloadTime / 100 : 0),
        minute,
        type,
        team: inc.isHome ? "home" : "away",
        player: inc.player?.name || null,
        playerIn,
        playerOut,
        text,
      };
    })
    .filter(Boolean);
}

// ─── H2H mapping ──────────────────────────────────────────────────
// content.h2h.matches[] — each: { home, away, league, time, status }
//   status.scoreStr — e.g. "2 - 1", "0 - 0"
//   status.finished  — boolean
// content.h2h.summary — [homeTeamWins, draws, awayTeamWins]

function parseScoreStr(scoreStr) {
  if (!scoreStr || typeof scoreStr !== "string") return [null, null];
  const parts = scoreStr.split(/\s*[-–]\s*/);
  if (parts.length !== 2) return [null, null];
  const h = parseInt(parts[0], 10);
  const a = parseInt(parts[1], 10);
  return [Number.isNaN(h) ? null : h, Number.isNaN(a) ? null : a];
}

function mapH2H(h2hRoot, currentHomeId, currentAwayId) {
  const matches = h2hRoot?.matches;
  if (!Array.isArray(matches) || !matches.length) return null;

  const summaryArr = Array.isArray(h2hRoot?.summary) ? h2hRoot.summary : [];
  // summary is [homeTeamWins, draws, awayTeamWins] from backend perspective
  const backendHomeWins = summaryArr[0] ?? 0;
  const backendDraws = summaryArr[1] ?? 0;
  const backendAwayWins = summaryArr[2] ?? 0;

  // Sort matches by date descending (most recent first)
  const sorted = [...matches].sort((a, b) => {
    const da = a?.time?.utcTime?.$date || a?.time?.utcTime || 0;
    const db = b?.time?.utcTime?.$date || b?.time?.utcTime || 0;
    return (
      (typeof db === "string" ? new Date(db).getTime() : db) -
      (typeof da === "string" ? new Date(da).getTime() : da)
    );
  });

  const mapped = sorted.map((m) => {
    const isFinished = m?.status?.finished === true;
    const scoreStr = m?.status?.scoreStr || null;
    const [homeScore, awayScore] = parseScoreStr(scoreStr);

    // Determine winner relative to the CURRENT match's home team
    // An H2H match might have either team as home/away
    let result = null; // 'home' | 'away' | 'draw'
    if (isFinished && homeScore != null && awayScore != null) {
      if (homeScore > awayScore) {
        // The home team in THIS H2H match won.
        // Is that the current match's home team?
        result = m?.home?.id === currentHomeId ? "home" : "away";
      } else if (homeScore < awayScore) {
        result = m?.away?.id === currentHomeId ? "home" : "away";
      } else {
        result = "draw";
      }
    }

    return {
      home: { id: m?.home?.id, name: m?.home?.name || "" },
      away: { id: m?.away?.id, name: m?.away?.name || "" },
      league: m?.league?.name || null,
      leagueId: m?.league?.id || null,
      date: m?.time?.utcTime?.$date || m?.time?.utcTime || null,
      finished: isFinished,
      scoreStr,
      homeScore,
      awayScore,
      result, // from current-match perspective: 'home' | 'away' | 'draw'
    };
  });

  // ── Compute stats from finished matches with scores ──
  const finished = mapped.filter((m) => m.finished && m.homeScore != null);
  let homeWins = 0,
    awayWins = 0,
    draws = 0;
  let homeGoals = 0,
    awayGoals = 0;
  let biggestHomeWin = null; // { margin, scoreStr, date }
  let biggestAwayWin = null;
  let biggestDraw = null;

  finished.forEach((m) => {
    const hs = m.homeScore;
    const as = m.awayScore;

    if (m.result === "home") homeWins++;
    else if (m.result === "away") awayWins++;
    else draws++;

    // Goals scored by each team from current-match perspective
    // If current home is the H2H home: homeGoals += hs, awayGoals += as
    if (m.home.id === currentHomeId) {
      homeGoals += hs;
      awayGoals += as;
    } else {
      homeGoals += as;
      awayGoals += hs;
    }

    const margin = Math.abs(hs - as);
    if (m.result === "home") {
      if (!biggestHomeWin || margin > biggestHomeWin.margin) {
        biggestHomeWin = {
          margin,
          homeScore: hs,
          awayScore: as,
          scoreStr: m.scoreStr,
          date: m.date,
          homeName: m.home.name,
          awayName: m.away.name,
        };
      }
    } else if (m.result === "away") {
      if (!biggestAwayWin || margin > biggestAwayWin.margin) {
        biggestAwayWin = {
          margin,
          homeScore: hs,
          awayScore: as,
          scoreStr: m.scoreStr,
          date: m.date,
          homeName: m.home.name,
          awayName: m.away.name,
        };
      }
    } else {
      if (
        !biggestDraw ||
        margin > biggestDraw.margin ||
        (margin === 0 && hs > (biggestDraw?.homeScore ?? 0))
      ) {
        biggestDraw = {
          margin,
          homeScore: hs,
          awayScore: as,
          scoreStr: m.scoreStr,
          date: m.date,
          homeName: m.home.name,
          awayName: m.away.name,
        };
      }
    }
  });

  // Prefer backend summary counts over computed ones
  const useBackendSummary = summaryArr.length === 3;
  const totalMatches = mapped.length;
  const totalFinished = finished.length;
  const avgGoals =
    totalFinished > 0
      ? ((homeGoals + awayGoals) / totalFinished).toFixed(1)
      : "0.0";
  const lastMeeting = sorted[0]
    ? sorted[0].time?.utcTime?.$date || sorted[0].time?.utcTime || null
    : null;

  // ── Longest winning streak ──
  // Form from most recent to oldest
  const formStrip = mapped
    .filter((m) => m.finished && m.result)
    .map((m) => m.result); // 'home' | 'away' | 'draw'
  // home win = W, away win = L, draw = D

  let longestHomeStreak = 0,
    longestAwayStreak = 0;
  let currentStreak = 0,
    streakTeam = null;
  formStrip.forEach((r) => {
    if (r === streakTeam && r !== "draw") {
      currentStreak++;
    } else {
      currentStreak = 1;
      streakTeam = r;
    }
    if (r === "home")
      longestHomeStreak = Math.max(longestHomeStreak, currentStreak);
    else if (r === "away")
      longestAwayStreak = Math.max(longestAwayStreak, currentStreak);
  });

  // Biggest victory overall
  const biggestVictory =
    [biggestHomeWin, biggestAwayWin]
      .filter(Boolean)
      .sort((a, b) => b.margin - a.margin)[0] || null;

  return {
    matches: mapped,
    stats: {
      totalMatches,
      homeWins: useBackendSummary ? backendHomeWins : homeWins,
      awayWins: useBackendSummary ? backendAwayWins : awayWins,
      draws: useBackendSummary ? backendDraws : draws,
      homeGoals,
      awayGoals,
      avgGoals,
      biggestVictory,
      longestHomeWinStreak: longestHomeStreak,
      longestAwayWinStreak: longestAwayStreak,
      lastMeetingDate: lastMeeting,
    },
    formStrip,
    hasScores: finished.length > 0,
    lastMatch: mapped[0] || null,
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
  const groups = statsRoot?.Periods?.All?.stats || [];
  const seen = new Set();
  const rows = [];
  groups.forEach((group) => {
    (group?.stats || []).forEach((s) => {
      if (seen.has(s?.key) || !Array.isArray(s?.stats) || s.stats.length < 2)
        return;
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
// Backend structure powering this (from prompt.txt / sample payload):
//   general — matchId, leagueName, leagueRoundName/matchRound, matchTimeUTCDate,
//             plus optionally venue, referee, attendance, weather (future-proof)
//   content.matchFacts.events.events            — chronological live fact/event feed
//   content.matchFacts.events.penaltyShootoutEvents — shootout kicks
//   content.stats.Periods.All.stats             — already flattened via flattenStats()
//   content.lineup.{homeTeam,awayTeam}.formation / .coach
//
// Every fact is optional. Only fields that exist in the payload are rendered —
// nothing here assumes a fixed/exhaustive backend schema, and unknown event
// types degrade gracefully to a generic icon + humanized label instead of
// being dropped or crashing.

/** Build a fact entry, or null if there's no value to show. */
function fact(kind, title, value, description = null) {
  if (value === null || value === undefined || value === "") return null;
  return {
    id: `${kind}-${title}`,
    kind,
    title,
    value: String(value),
    description: description || null,
  };
}

/** "AddedTime" -> "Added Time", "PenaltyShootout" -> "Penalty Shootout" */
function humanizeType(type) {
  if (!type) return "Event";
  return type.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}

/** Map a stat row's backend key to an icon kind, via loose keyword matching
 *  so newly added stat keys still get a sensible (if generic) icon. */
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
  return `${h} – ${a}`;
}

/** Kind resolution for the live fact/event feed. Keyword-based (not an
 *  enumerated switch) so unrecognized backend event types still resolve
 *  to a reasonable icon instead of breaking. */
function kindForFactEvent(e) {
  const t = (e?.type || "").toLowerCase();
  if (t.includes("card"))
    return (e?.card || "").toLowerCase() === "red" ? "redCard" : "yellowCard";
  if (t.includes("sub")) return "substitution";
  if (t.includes("shootout")) return "shootout";
  if (
    t.includes("missedpenalty") ||
    (t.includes("penalty") && t.includes("miss"))
  )
    return "penaltyMiss";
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

/** Builds a human-readable description for a single fact/event, drawing on
 *  whichever fields the backend happened to include for that event. */
function describeFactEvent(e) {
  const parts = [];
  if (e?.card) parts.push(`${e.card} Card`);
  if (e?.fullName) parts.push(e.fullName);
  if (
    Array.isArray(e?.swap) &&
    e.swap.length === 2 &&
    e.swap[0]?.name &&
    e.swap[1]?.name
  ) {
    parts.push(`${e.swap[0].name} → ${e.swap[1].name}`);
  }
  if (e?.goalDescription) parts.push(e.goalDescription);
  if (e?.minutesAddedStr) parts.push(e.minutesAddedStr);
  if (!parts.length) parts.push(humanizeType(e?.type));
  return parts.join(" · ");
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
  if (e?.overloadTime != null && e.overloadTime > 0)
    return `${e.time}+${e.overloadTime}'`;
  return `${e.time}'`;
}

function buildFactFeedItem(e, i) {
  const kind = kindForFactEvent(e);
  let title = humanizeType(e?.type);
  let value = describeFactEvent(e);

  if (kind === "half") {
    title = "Period";
    value = periodLabel(e?.time);
  } else if (e?.type === "PenaltyShootout") {
    title = "Penalty Shootout";
    value = `${e?.homeScore ?? "–"} - ${e?.awayScore ?? "–"}`;
  }

  return {
    id: `fact-evt-${e?.eventId ?? e?.type ?? "evt"}-${e?.time ?? i}-${i}`,
    kind,
    title,
    value,
    minute: buildFactMinute(e),
    sortMinute:
      (e?.time ?? 0) + (e?.overloadTime ? e.overloadTime / 100 : 0) + i / 1000,
  };
}

function findCaptain(team) {
  const pool = [...(team?.starters || []), ...(team?.subs || [])];
  const c = pool.find((p) => p?.isCaptain || p?.captain);
  return c?.name || null;
}

function findPlayerOfMatch(d, lineupHome, lineupAway) {
  const direct =
    d?.content?.matchFacts?.playerOfTheMatch || d?.content?.playerOfTheMatch;
  if (direct)
    return (typeof direct === "string" ? direct : direct?.name) || null;
  const pool = [
    ...(lineupHome?.starters || []),
    ...(lineupHome?.subs || []),
    ...(lineupAway?.starters || []),
    ...(lineupAway?.subs || []),
  ];
  const p = pool.find(
    (pl) => pl?.isManOfTheMatch || pl?.manOfTheMatch || pl?.potm,
  );
  return p?.name || null;
}

/**
 * Builds the data for the Facts tab: grouped fact cards + a chronological
 * live event feed. Every group/item is included only when backend data for
 * it actually exists — nothing is hardcoded or mocked.
 */
function buildFacts(d, ctx) {
  const { flatStats, lineupHome, lineupAway } = ctx;
  const general = d?.general || {};
  const header = d?.header || {};
  const status = header?.status || {};
  const groups = [];

  // ── Match Information ── (kept separate from `groups`: rendered in the
  // Overview tab instead of the Facts tab — see MatchDetails.jsx)
  const matchInfo = [];
  const venue = general?.venue;
  if (venue)
    matchInfo.push(
      fact(
        "venue",
        "Venue",
        typeof venue === "string" ? venue : venue?.name,
        venue?.city || null,
      ),
    );
  const referee = general?.referee;
  if (referee)
    matchInfo.push(
      fact(
        "referee",
        "Referee",
        typeof referee === "string" ? referee : referee?.name,
        referee?.countryName || null,
      ),
    );
  if (general?.attendance != null) {
    matchInfo.push(
      fact(
        "attendance",
        "Attendance",
        Number(general.attendance).toLocaleString(),
      ),
    );
  }
  if (general?.leagueName)
    matchInfo.push(fact("competition", "Competition", general.leagueName));
  const round = general?.leagueRoundName || general?.matchRound;
  if (round) matchInfo.push(fact("round", "Round", round));
  const kickoffIso =
    general?.matchTimeUTCDate?.$date || general?.matchTimeUTCDate;
  if (kickoffIso)
    matchInfo.push(fact("kickoff", "Kick-off", formatKickoffFull(kickoffIso)));
  const matchInfoFacts = matchInfo.filter(Boolean);
  const matchInfoGroup = matchInfoFacts.length
    ? { name: "Match Information", items: matchInfoFacts }
    : null;

  // ── Conditions ──
  const weather = general?.weather || d?.content?.weather;
  const conditions = [];
  if (weather) {
    const weatherLabel =
      typeof weather === "string"
        ? weather
        : weather?.description || weather?.main;
    conditions.push(fact("weather", "Weather", weatherLabel));
    const temp = weather?.temperature ?? weather?.temp;
    if (temp != null)
      conditions.push(fact("temperature", "Temperature", `${temp}°C`));
    const wind = weather?.wind ?? weather?.windSpeed;
    if (wind != null) conditions.push(fact("wind", "Wind", `${wind} km/h`));
  }
  const conditionFacts = conditions.filter(Boolean);
  if (conditionFacts.length)
    groups.push({ name: "Conditions", items: conditionFacts });

  // ── Live Match data (returned separately for the Stats tab, NOT in Facts) ──
  // "Comment" entries are backend commentary, not real match events — excluded entirely.
  const rawEvents = d?.content?.matchFacts?.events?.events;
  const eventsArr = Array.isArray(rawEvents)
    ? rawEvents.filter(
        (e) =>
          e && e.time != null && (e.type || "").toLowerCase() !== "comment",
      )
    : [];
  const liveMatchFacts = [];
  const lastAdded = [...eventsArr]
    .reverse()
    .find((e) => /added.?time/i.test(e?.type || ""));
  if (lastAdded) {
    liveMatchFacts.push(
      fact(
        "addedTime",
        "Added Time",
        lastAdded.minutesAddedStr ||
          (lastAdded.minutesAddedInput != null
            ? `+${lastAdded.minutesAddedInput} min`
            : null),
      ),
    );
  }
  const varEvent = [...eventsArr]
    .reverse()
    .find((e) => /var/i.test(e?.type || ""));
  if (varEvent) {
    liveMatchFacts.push(
      fact(
        "var",
        "VAR Review",
        varEvent.text || varEvent.reason || humanizeType(varEvent.type),
      ),
    );
  }
  const lastEvent = eventsArr[eventsArr.length - 1];
  if (lastEvent && status?.started && !status?.cancelled) {
    liveMatchFacts.push(
      fact(
        "lastEvent",
        "Last Event",
        describeFactEvent(lastEvent),
        buildFactMinute(lastEvent),
      ),
    );
  }
  // Live stat fields from the stats block (possession phase, dangerous attack, etc.)
  const liveStatKeys = [
    "BallPossesion",
    "DangerousAttack",
    "Pressure",
    "Momentum",
    "BallInPlay",
    "PossessionPhase",
  ];
  liveStatKeys.forEach((key) => {
    const row = (flatStats || []).find((s) => s.key === key);
    if (row) {
      liveMatchFacts.push(
        fact(kindForStatKey(key), row.title, formatStatPair(row)),
      );
    }
  });

  // ── Statistics ──
  const wantedStatKeys = [
    "BallPossesion",
    "expected_goals",
    "total_shots",
    "ShotsOnTarget",
    "corners",
    "fouls",
    "accurate_passes",
    "Offsides",
    "long_balls_accurate",
    "accurate_crosses",
    "clearances",
    "keeper_saves",
  ];
  const statFacts = wantedStatKeys
    .map((key) => {
      const row = (flatStats || []).find((s) => s.key === key);
      if (!row) return null;
      return fact(kindForStatKey(key), row.title, formatStatPair(row));
    })
    .filter(Boolean);
  if (statFacts.length) groups.push({ name: "Statistics", items: statFacts });

  // ── Team Information ──
  const teamInfo = [];
  if (lineupHome?.formation || lineupAway?.formation) {
    teamInfo.push(
      fact(
        "formation",
        "Formation",
        [lineupHome?.formation, lineupAway?.formation]
          .filter(Boolean)
          .join("  vs  "),
      ),
    );
  }
  if (lineupHome?.coach?.name || lineupAway?.coach?.name) {
    teamInfo.push(
      fact(
        "coach",
        "Coach",
        [lineupHome?.coach?.name, lineupAway?.coach?.name]
          .filter(Boolean)
          .join(" · "),
      ),
    );
  }
  const captain = findCaptain(lineupHome) || findCaptain(lineupAway);
  if (captain) teamInfo.push(fact("captain", "Captain", captain));
  const potm = findPlayerOfMatch(d, lineupHome, lineupAway);
  if (potm) teamInfo.push(fact("potm", "Player of the Match", potm));
  const teamInfoFacts = teamInfo.filter(Boolean);
  if (teamInfoFacts.length)
    groups.push({ name: "Team Information", items: teamInfoFacts });

  // ── Chronological event feed (newest first) ── "Comment" entries excluded (see above).
  const shootoutEvents = d?.content?.matchFacts?.events?.penaltyShootoutEvents;
  const feedSource = [
    ...eventsArr,
    ...(Array.isArray(shootoutEvents)
      ? shootoutEvents.filter(
          (e) =>
            e && e.time != null && (e.type || "").toLowerCase() !== "comment",
        )
      : []),
  ];
  const eventFeed = feedSource
    .map((e, i) => buildFactFeedItem(e, i))
    .sort((a, b) => b.sortMinute - a.sortMinute);

  // Live Match facts are returned separately for the Stats tab, NOT in the Facts tab.
  // eventFeed is also excluded from the Facts tab — moved to Stats Live Match card.
  return {
    matchInfo: matchInfoGroup,
    groups,
    liveMatch: liveMatchFacts.filter(Boolean),
    eventFeed,
  };
}

// ─── Main mapper ──────────────────────────────────────────────────

export function mapMatchDetail(raw) {
  // Handle both API format (nested under MatchDetailData) and WebSocket format (flat)
  const d = raw?.MatchDetailData || raw;

  if (!d) return null;

  const { content, general, header } = d;
  const teams = Array.isArray(header?.teams) ? header.teams : [];
  const [homeTeam, awayTeam] = teams;
  const status = header?.status || {};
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

  // Coach cards (e.g. yellowCard on coach)
  const lineupHome = content?.lineup?.homeTeam;
  const lineupAway = content?.lineup?.awayTeam;
  const coachEvents = [
    ...collectCoachEvents(lineupHome, true),
    ...collectCoachEvents(lineupAway, false),
  ];

  // ── Incidents (yellow cards, subs, VAR, etc.) ──
  const incidentEvents = collectIncidentsEvents(content?.incidents);

  // Deduplicate: if incidents already produced goal/red events that overlap
  // with header.events, keep the header version (more detailed)
  const incidentKeys = new Set(
    incidentEvents.map((e) => `${e.type}-${e.sortMinute}-${e.player}`),
  );
  const filteredIncidents = incidentEvents.filter((e) => {
    // Skip goal/red events already covered by header.events
    if (
      (e.type === "goal" ||
        e.type === "own-goal" ||
        e.type === "penalty-goal" ||
        e.type === "red") &&
      goalEvents
        .concat(redCardEvents)
        .some(
          (h) =>
            h.type === e.type &&
            h.sortMinute === e.sortMinute &&
            h.player === e.player,
        )
    ) {
      return false;
    }
    return true;
  });

  const allEvents = [
    ...goalEvents,
    ...redCardEvents,
    ...coachEvents,
    ...filteredIncidents,
  ].sort((a, b) => (a.sortMinute ?? 0) - (b.sortMinute ?? 0));

  // ── Goal scorers for scoreboard header (surname only) ──
  const homeGoalScorers = goalEvents
    .filter((e) => e.team === "home")
    .map((e) => ({
      player: toSurname(e.player),
      minute: e.minute,
      type: e.type,
    }));

  const awayGoalScorers = goalEvents
    .filter((e) => e.team === "away")
    .map((e) => ({
      player: toSurname(e.player),
      minute: e.minute,
      type: e.type,
    }));

  // ── Red card counts per team ──
  const homeRedCards = redCardEvents.filter((e) => e.team === "home").length;
  const awayRedCards = redCardEvents.filter((e) => e.team === "away").length;

  // ── Lineups ──
  const hasLineups = !!(
    lineupHome?.starters?.length && lineupAway?.starters?.length
  );

  // ── Status string ──
  let statusShort = "";
  const isCancelled = !!status?.cancelled;
  if (isCancelled) {
    statusShort = "Cancelled";
  } else if (status?.finished) {
    statusShort = status?.reason?.short || "FT";
  } else if (isLive) {
    const reasonShort = status?.reason?.short ?? "";
    const liveTimeShort = status?.liveTime?.short ?? "";
    const matchTime = status?.matchTime ?? "";
    if (reasonShort && !/\d/.test(reasonShort)) {
      statusShort = reasonShort;
    } else if (/\d/.test(liveTimeShort)) {
      statusShort = liveTimeShort;
    } else if (matchTime != null && matchTime !== "") {
      statusShort = `${matchTime}'`;
    } else if (reasonShort) {
      statusShort = reasonShort;
    } else {
      statusShort = "LIVE";
    }
  } else {
    statusShort = status?.reason?.short || "";
  }

  // ── H2H ──
  const homeName = homeTeam?.name ?? general?.homeTeam?.name ?? "Home";
  const awayName = awayTeam?.name ?? general?.awayTeam?.name ?? "Away";
  const homeId = homeTeam?.id ?? general?.homeTeam?.id;
  const awayId = awayTeam?.id ?? general?.awayTeam?.id;
  const h2h = mapH2H(content?.h2h, homeId, awayId);

  // ── Facts ──
  const flatStats = flattenStats(content?.stats);
  const facts = buildFacts(d, { flatStats, lineupHome, lineupAway });

  return {
    general: {
      matchId: general?.matchId,
      round: general?.leagueRoundName ?? general?.matchRound ?? null,
      leagueName: general?.leagueName ?? null,
      venue: general?.venue ?? null,
      referee: general?.referee ?? null,
      attendance: general?.attendance ?? null,
      kickoff: general?.matchTimeUTCDate ?? null,
    },
    header: {
      status: {
        short: statusShort,
        long: status?.reason?.long || null,
        finished: !!status?.finished,
        started: !!status?.started,
        cancelled: isCancelled,
      },
      home: {
        id: homeTeam?.id ?? general?.homeTeam?.id,
        name: homeName,
        short: homeName,
        score: homeTeam?.score ?? null,
        fifaRank: homeTeam?.fifaRank ?? null,
        logo:
          homeTeam?.imageUrl ||
          teamLogoUrl(homeTeam?.id ?? general?.homeTeam?.id),
        goalScorers: homeGoalScorers,
        redCards: homeRedCards,
      },
      away: {
        id: awayTeam?.id ?? general?.awayTeam?.id,
        name: awayName,
        short: awayName,
        score: awayTeam?.score ?? null,
        fifaRank: awayTeam?.fifaRank ?? null,
        logo:
          awayTeam?.imageUrl ||
          teamLogoUrl(awayTeam?.id ?? general?.awayTeam?.id),
        goalScorers: awayGoalScorers,
        redCards: awayRedCards,
      },
    },
    events: allEvents,
    h2h,
    stats: flatStats,
    facts,
    lineups: hasLineups
      ? {
          home: {
            formation: lineupHome?.formation,
            startXI: mapStartXI(lineupHome?.starters),
            subs: mapSubs(lineupHome?.subs),
          },
          away: {
            formation: lineupAway?.formation,
            startXI: mapStartXI(lineupAway?.starters),
            subs: mapSubs(lineupAway?.subs),
          },
        }
      : null,
    playerRatings: {
      byId: mapPlayerRatings(content?.playerStats),
      motmIds: buildMotmIds(lineupHome, lineupAway),
    },
    momentum: null,
    prediction: null,
    isLive,
  };
}

export default mapMatchDetail;
