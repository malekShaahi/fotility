import { hashData } from "../../../core/utils/chackUpdated.js";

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
