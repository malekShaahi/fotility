// Converts raw backend payloads into the flat shapes the
// UI components already consume.

function teamLogoUrl(teamId) {
  if (teamId == null) return null;
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}.png`;
}

function deriveStatus(raw) {
  if (!raw) return "UPCOMING";
  if (raw.cancelled) return "CANCELLED";
  if (raw.finished) return "FT";
  // Prefer the backend's explicit statusShort (HT, ET, Break, Susp., …)
  // over the generic LIVE label. Only fall back to LIVE when the backend
  // doesn't provide a useful statusShort.
  const ss = raw.statusShort;
  if (raw.started) {
    if (ss && ss !== "LIVE") return ss;
    return "LIVE";
  }
  return "UPCOMING";
}

function parseScoreStr(scoreStr) {
  if (!scoreStr) return [null, null];
  const parts = String(scoreStr)
    .split("-")
    .map((n) => parseInt(n.trim(), 10));
  return [
    Number.isNaN(parts[0]) ? null : parts[0],
    Number.isNaN(parts[1]) ? null : parts[1],
  ];
}

/**
 * Build minute string with added time support.
 * The liveTime.short from backend may already include "+2'" etc.
 * Fallback: check matchTime + addedTime.
 */
/**
 * Build the status/minute string shown on match cards & list views.
 *
 * Priority (matches the user requirement exactly):
 * 1. If cancelled  → "Cancelled"
 * 2. If finished  → backend reason.short, fallback "FT"
 * 3. If backend statusShort exists (HT, ET, Pen, Break, Susp., Postp., AET, …)
 *    → use it verbatim — do NOT replace with a minute.
 * 4. If liveTime.short contains a digit (e.g. "45+2'") → use it.
 * 5. If matchTime is a number → build "X'" / "X+Y'".
 * 6. Fallback → empty string.
 */
function buildListMinute(raw, status) {
  if (status === "CANCELLED") return "Cancelled";
  if (status === "FT") return raw?.statusShort || "FT";

  // Non-minute statusShort from backend (HT, ET, Break, Pen, Susp., Postp., AET …)
  const ss = raw?.statusShort;
  if (ss && ss !== "LIVE" && !/\d/.test(ss)) return ss;

  // Running minute
  const liveTimeShort = raw?.liveTime?.short;
  if (liveTimeShort && /\d/.test(liveTimeShort)) return liveTimeShort;

  const matchTime = raw?.matchTime;
  const addedTime = raw?.addedTime;
  if (status === "LIVE" && matchTime != null) {
    return addedTime ? `${matchTime}+${addedTime}'` : `${matchTime}'`;
  }

  return "";
}

/** Count red cards for a side from list-match raw data. */
function countRedCards(raw, side) {
  const teams = Array.isArray(raw?.teams) ? raw.teams : [];
  const idx = side === "home" ? 0 : 1;
  if (teams[idx]?.redCards != null) return Number(teams[idx].redCards) || 0;
  const key = side === "home" ? "homeTeam" : "awayTeam";
  if (raw?.[key]?.redCards != null) return Number(raw[key].redCards) || 0;
  return 0;
}

/** GET /leagues → leagueData[] */
export function mapLeague(raw) {
  if (!raw) return null;
  // The API returns `leagueId`; the UI (routes, keys, navigation) uses `id`.
  // Expose both so `/leagues/${l.id}` never becomes `/leagues/undefined`.
  const id = raw.leagueId ?? raw.id ?? null;
  return {
    id,
    leagueId: id,
    season: raw.season,
    name: raw.name,
    country: raw.country,
    gender: raw.gender,
    latestSeason: raw.latestSeason,
    seopath: raw.seopath,
    shortName: raw.shortName,
    topScorer: raw.topScorer,
    leagueColor: raw.leagueColor,
  };
}

/**
 * Maps one entry from matchData[] — used by /matches/today, /matches?date=,
 * /matches/live and the matchData[] block inside /leagues/:id.
 */
export function mapMatch(raw) {
  if (!raw) return null;
  const [homeScore, awayScore] = parseScoreStr(raw.scoreStr);
  const status = deriveStatus(raw);
  const homeTeam = raw.homeTeam ?? {
    id: null,
    name: "Home",
    shortName: "Home",
  };
  const awayTeam = raw.awayTeam ?? {
    id: null,
    name: "Away",
    shortName: "Away",
  };
  const teams = Array.isArray(raw.teams) ? raw.teams : [];

  return {
    id: Number(raw.matchId),
    leagueId: raw.leagueId ?? raw.parentLeagueId ?? null,
    leagueName: raw.leagueName ?? null,
    leagueLogo:
      raw.leagueLogo ??
      raw.leagueLogoUrl ??
      raw.leagueImageUrl ??
      raw.tournament?.logo ??
      raw.tournament?.imageUrl ??
      null,
    round: raw.roundName ?? raw.round ?? null,
    status,
    minute: buildListMinute(raw, status),
    home: {
      id: homeTeam.id,
      name: homeTeam.name,
      nameFa: homeTeam.nameFa ?? null,
      short: homeTeam.shortName ?? homeTeam.name,
      score: homeScore,
      logo: teams?.[0]?.imageUrl || teamLogoUrl(homeTeam.id),
      redCards: countRedCards(raw, "home"),
    },
    away: {
      id: awayTeam.id,
      name: awayTeam.name,
      nameFa: awayTeam.nameFa ?? null,
      short: awayTeam.shortName ?? awayTeam.name,
      score: awayScore,
      logo: teams?.[1]?.imageUrl || teamLogoUrl(awayTeam.id),
      redCards: countRedCards(raw, "away"),
    },
    venue: raw.venue ?? null,
    kickoff: raw.utcTime,
  };
}

/** One row from tableData.groups[].standings[] */
export function mapStandingRow(raw) {
  if (!raw) return null;
  const [gf, ga] = (raw.scoresStr || "0-0")
    .split("-")
    .map((n) => parseInt(n, 10) || 0);
  return {
    teamId: raw.teamId,
    name: raw.shortName ?? raw.name,
    nameFa: raw.nameFa ?? null,
    played: raw.played ?? 0,
    wins: raw.wins ?? 0,
    draws: raw.draws ?? 0,
    losses: raw.losses ?? 0,
    gf,
    ga,
    pts: raw.pts ?? 0,
  };
}

/**
 * /leagues/:id groups tables by stage (e.g. World Cup groups). For flat
 * single-table leagues, pass groups[0].standings straight to StandingsTable.
 */
export function mapLeagueTable(tableData) {
  const groups = tableData?.groups;
  if (!Array.isArray(groups)) return [];
  return groups.map((g) => ({
    groupName: g?.groupName ?? "Group",
    standings: (g?.standings || []).map(mapStandingRow).filter(Boolean),
  }));
}
