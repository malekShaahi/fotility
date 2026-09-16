import { hashData } from "../../../core/utils/chackUpdated.js";

const mapStanding = (t) => ({
  teamId: t.id,
  name: t.name,
  shortName: t.shortName,
  played: t.played,
  wins: t.wins,
  draws: t.draws,
  losses: t.losses,
  scoresStr: t.scoresStr,
  goalConDiff: t.goalConDiff,
  pts: t.pts,
  idx: t.idx,
  qualColor: t.qualColor,
});

export const extractDetail = (apiData, leagueId, season) => {
  const d = apiData.details || {};
  const topScorerRaw = apiData.stats?.players?.find(
    (p) => p.header === "Top scorer",
  )?.participant;

  return {
    leagueId,
    season,
    name: d.name,
    shortName: d.shortName,
    country: d.country,
    gender: d.gender,
    latestSeason: d.latestSeason,
    leagueColor: d.leagueColor,
    seopath: d.seopath,
    allAvailableSeasons: apiData.allAvailableSeasons || [],
    topScorer: topScorerRaw
      ? {
          playerId: topScorerRaw.id,
          name: topScorerRaw.name,
          teamId: topScorerRaw.teamId,
          teamName: topScorerRaw.teamName,
          goals: topScorerRaw.value,
        }
      : null,
  };
};

export const extractTable = (apiData, leagueId, season) => {
  const tableBlock = apiData.table?.[0]?.data;
  if (!tableBlock) return null;

  let groups = [];

  if (Array.isArray(tableBlock.tables)) {
    // حالت جام جهانی: چند گروه
    groups = tableBlock.tables.map((g) => ({
      groupName: g.leagueName,
      groupLeagueId: g.leagueId,
      standings: (g.table?.all || []).map(mapStanding),
    }));
  } else if (tableBlock.table?.all) {
    // حالت لیگ معمولی: یک گروه
    groups = [
      {
        groupName: tableBlock.leagueName,
        groupLeagueId: tableBlock.leagueId,
        standings: tableBlock.table.all.map(mapStanding),
      },
    ];
  }

  return { leagueId, season, legend: tableBlock.legend || [], groups };
};

export const extractMatches = (apiData, leagueId, season) => {
  const matches = apiData.fixtures?.allMatches || [];

  return matches.map((m) => ({
    matchId: m.id,
    leagueId,
    season,
    round: m.round,
    roundName: m.roundName,
    group: m.group || null,
    homeTeam: {
      id: Number(m.home.id),
      name: m.home.name,
      shortName: m.home.shortName,
    },
    awayTeam: {
      id: Number(m.away.id),
      name: m.away.name,
      shortName: m.away.shortName,
    },
    liveTime: m.status?.liveTime,
    utcTime: m.status?.utcTime ? new Date(m.status.utcTime) : null,
    finished: m.status?.finished || false,
    started: m.status?.started || false,
    cancelled: m.status?.cancelled || false,
    scoreStr: m.status?.scoreStr || null,
    statusShort: m.status?.reason?.short || null,
    statusLong: m.status?.reason?.long || null,
    pageUrl: m.pageUrl,
    apiHash: hashData(m),
  }));
};

export const extractPlayoff = (apiData, leagueId, season) => {
  if (!apiData.playoff) return null;

  const rounds = (apiData.playoff.rounds || []).map((r) => ({
    stage: r.stage,
    participantCount: r.participantCount,
    matchups: (r.matchups || []).map((mu) => ({
      stage: mu.stage,
      drawOrder: mu.drawOrder,
      homeTeamId: mu.homeTeamId,
      awayTeamId: mu.awayTeamId,
      homeTeam: mu.homeTeam,
      awayTeam: mu.awayTeam,
      homeScore: mu.homeScore,
      awayScore: mu.awayScore,
      winner: mu.winner,
      matches: (mu.matches || []).map((mm) => ({
        matchId: mm.matchId,
        homeTeamId: mm.home?.id,
        awayTeamId: mm.away?.id,
        homeScore: mm.home?.score,
        awayScore: mm.away?.score,
        utcTime: mm.status?.utcTime ? new Date(mm.status.utcTime) : null,
        finished: mm.status?.finished || false,
        scoreStr: mm.status?.scoreStr || null,
        pageUrl: mm.pageUrl,
      })),
    })),
  }));

  return { leagueId, season, rounds };
};
