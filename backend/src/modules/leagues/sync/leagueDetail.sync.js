import { performance } from "node:perf_hooks";
import pLimit from "p-limit";
import getLeagueDetail from "../../../integrations/fotmob/services/leagueDetail.service.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Playoff from "../../matches/models/Playoff.js";
import League from "../models/League.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import {
  extractDetail,
  extractTable,
  extractPlayoff,
} from "../mappers/leagueMappers.js";
import logger from "../../../config/logger.js";
import { redisClient } from "../../../redis/cleint.js";
import {
  updateMatchData,
  refreshMatchCaches,
} from "../../matches/sync/match.sync.js";

const LEAGUE_CACHE_TTL_SECONDS = 6 * 60 * 60;

const limit = pLimit(8);

const processleagues = async (cursor) => {
  const lists = [];

  for await (const league of cursor) {
    lists.push(limit(() => updateLeagueDetail(league.id)));
  }

  await Promise.all(lists);
};

const updateLeagueDetail = async (leagueId) => {
  try {
    const redisLeagueKey = `redis:league:${leagueId}`;

    let start = performance.now();
    const apiData = await getLeagueDetail(leagueId);
    logger.info(`api data: ${(performance.now() - start).toFixed(2)}ms`);
    const season = apiData.details?.latestSeason;

    start = performance.now();
    const detail = extractDetail(apiData, leagueId, season);
    await LeagueDetail.findOneAndUpdate({ leagueId, season }, detail, {
      upsert: true,
      returnDocument: "after",
    });
    logger.info(`detail: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const table = extractTable(apiData, leagueId, season);
    if (table) {
      await Table.findOneAndUpdate({ leagueId, season }, table, {
        upsert: true,
        returnDocument: "after",
      });
    }
    logger.info(`table: ${(performance.now() - start).toFixed(2)}ms`);

    const matches = await updateMatchData(apiData, leagueId, season);

    start = performance.now();
    const playoff = extractPlayoff(apiData, leagueId, season);
    if (playoff) {
      await Playoff.findOneAndUpdate({ leagueId, season }, playoff, {
        upsert: true,
        returnDocument: "after",
      });
    }
    logger.info(`playoffs: ${(performance.now() - start).toFixed(2)}ms`);

    await redisClient.setEx(
      redisLeagueKey,
      LEAGUE_CACHE_TTL_SECONDS,
      JSON.stringify({
        table,
        matches,
        playOff: playoff,
        leagueDetails: detail,
      }),
    );

    logger.info(`League ${leagueId} (${apiData.details?.name}) updated`);
  } catch (error) {
    logger.error(error, `update league ditail error`);
  }
};

const updateAllLeaguesDetails = async () => {
  if (!acquire("all-league-detail-sync")) return;
  try {
    const cursor = await League.find().lean().cursor();
    let start = performance.now();
    await processleagues(cursor);

    await refreshMatchCaches();
    logger.info(`update league: ${(performance.now() - start).toFixed(2)}ms`);
    logger.info("Done.");
  } catch (error) {
    logger.error(error, `error all league detail update`);
  } finally {
    release("all-league-detail-sync");
  }
};

export { updateLeagueDetail, updateAllLeaguesDetails };
