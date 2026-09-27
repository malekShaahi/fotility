import {
  getLeagueDetailWithId,
  getMatchWithLeagueId,
  getPlayOffWithLeagueId,
  getTableWithLeagueId,
} from "./leagues.service.js";

export const leagueDetails = async (id, season, { limit, page }) => {
  const [tableData, matchData, playOffsData, leagueDetailData] =
    await Promise.all([
      getTableWithLeagueId(id, season),
      getMatchWithLeagueId(id, season, { limit, page }),
      getPlayOffWithLeagueId(id, season),
      getLeagueDetailWithId(id, season),
    ]);

  if (!matchData.length || !leagueDetailData) {
    throw new ApiError(
      404,
      "This league does not exist, or no match has been recorded for it.",
    );
  }

  return {
    table: tableData,
    matches: matchData,
    playOff: playOffsData,
    leagueDetails: leagueDetailData,
  };
};
