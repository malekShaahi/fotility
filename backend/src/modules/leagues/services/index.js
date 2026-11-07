import {
  getLeagueDetailWithId,
  getMatchWithLeagueId,
  getPlayOffWithLeagueId,
  getTableWithLeagueId,
} from "./leagues.service.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import { redisClient } from "../../../redis/cleint.js";

const LEAGUE_CACHE_TTL_SECONDS = 6 * 60 * 60;

export const leagueDetails = async (id, season, { limit, page }) => {
  const redisLeagueKey = `redis:league:${id}`;

  const cachedLeagues = await redisClient.get(redisLeagueKey);

  if (cachedLeagues) {
    const result = JSON.parse(cachedLeagues);

    return result;
  }

  const [tableData, matchData, playOffsData, leagueDetailData] =
    await Promise.all([
      getTableWithLeagueId(id, season),
      getMatchWithLeagueId(id, season, { limit, page }),
      getPlayOffWithLeagueId(id, season),
      getLeagueDetailWithId(id, season),
    ]);

  if (!leagueDetailData) {
    throw new ApiError(
      404,
      "This league does not exist, or no match has been recorded for it.",
    );
  }

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(matchData);

  await redisClient.setEx(
    redisLeagueKey,
    LEAGUE_CACHE_TTL_SECONDS,
    JSON.stringify({
      table: tableData,
      matches: matches,
      playOff: playOffsData,
      leagueDetails: leagueDetailData,
    }),
  );

  return {
    table: tableData,
    matches: matches,
    playOff: playOffsData,
    leagueDetails: leagueDetailData,
  };
};
