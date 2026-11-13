export const extractMatchDetail = (apiData) => {
  const matchDetails = Array.isArray(apiData) ? apiData : [];

  return matchDetails.map((m) => {
    const rawContent =
      m.content && typeof m.content === "object" ? m.content : {};

    const rawH2h =
      rawContent.h2h && typeof rawContent.h2h === "object"
        ? rawContent.h2h
        : {};

    const safeMatches = Array.isArray(rawH2h.matches) ? rawH2h.matches : [];

    const saveData = {
      matchId: m.general.matchId,
      content: {
        h2h: {
          matches: safeMatches,
          summary: m.content.h2h.summary,
        },
        hasPlayoff: rawContent.hasPlayoff,
        lineup: rawContent.lineup || null,
        matchFacts: m.content.matchFacts || null,
        stats: rawContent.stats || null,
        playerStats: m.content.playerStats || null,
      },

      general: m.general || {},

      header: {
        events: {
          awayTeamGoals: m.header?.events?.awayTeamGoals || {},
          homeTeamGoals: m.header?.events?.homeTeamGoals || {},
          awayTeamRedCards: m.header?.events?.awayTeamRedCards || {},
          homeTeamRedCards: m.header?.events?.homeTeamRedCards || {},
        },
        status: m.header?.status || null,
        teams: m.header?.teams || [],
      },
    };
    return saveData;
  });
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
  }));
};
