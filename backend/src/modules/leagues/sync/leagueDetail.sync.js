import { performance } from "node:perf_hooks";
import pLimit from "p-limit";
import getLeagueDetail from "../../../integrations/fotmob/services/leagueDetail.service.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Match from "../../matches/models/Match.js";
import Playoff from "../../matches/models/Playoff.js";
import League from "../models/League.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import {
  extractDetail,
  extractTable,
  extractMatches,
  extractPlayoff,
} from "../mappers/leagueMappers.js";
import { getIO } from "../../../websocket/index.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import logger from "../../../config/logger.js";
import { redisClient, redisSubscriber } from "../../../redis/cleint.js";

// set time for today
const startOfDay = new Date(Date.now());
startOfDay.setHours(0, 0, 0, 0);
const tomorrow = new Date(startOfDay);
tomorrow.setDate(tomorrow.getDate() + 1);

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
    const LEAGUE_CACHE_TTL_SECONDS = 6 * 60 * 60;
    const MATCH_CACHE_TTL_SECONDS = 30 * 60;
    const redisLeagueKey = `redis:league:${leagueId}`;
    const redisMatchKey = `redis:matchbydate:${startOfDay}`;
    const redisLiveMatchKey = `redis:matches:live`;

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

    start = performance.now();
    const matches = extractMatches(apiData, leagueId, season);
    logger.info(`extractMatches: ${(performance.now() - start).toFixed(2)}ms`);

    if (matches.length) {
      start = performance.now();

      const bulkOps = matches.map((match) => ({
        updateOne: {
          filter: { leagueId: match.leagueId, matchId: match.matchId }, // ترکیبی
          update: { $set: match },
          upsert: true,
        },
      }));
      logger.info(`bulkOps: ${(performance.now() - start).toFixed(2)}ms`);

      try {
        start = performance.now();
        await Match.bulkWrite(bulkOps, { ordered: false });
        logger.info(
          `write data on db: ${(performance.now() - start).toFixed(2)}ms`,
        );
      } catch (err) {
        logger.error(err, `Some matches failed for league ${leagueId}:`);
      }
    }
    const io = getIO();

    start = performance.now();
    const liveMatches = await Match.find({
      started: true,
      finished: false,
      cancelled: false,
    }).lean();

    const updatedMatch = await Match.find({
      utcTime: { $gte: startOfDay, $lte: tomorrow },
    })
      .select(
        "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
      )
      .lean();

    logger.info(
      `find live matches: ${(performance.now() - start).toFixed(2)}ms`,
    );

    const enricher = new MatchDataEnricher();
    const matchesEnricher = await enricher.attachTeams(liveMatches);

    await redisClient.setEx(
      redisLiveMatchKey,
      MATCH_CACHE_TTL_SECONDS,
      JSON.stringify(matchesEnricher),
    );

    await redisSubscriber.subscribe("live:matches", (data) => {
      start = performance.now();
      io.of("/matches")
        .to("home-live")
        .emit("live-match-update", JSON.parse(data));
      logger.info(`Get Teams: ${(performance.now() - start).toFixed(2)}ms`);
    });

    await redisClient.publish("live:matches", JSON.stringify(matchesEnricher));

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
      redisMatchKey,
      MATCH_CACHE_TTL_SECONDS,
      JSON.stringify(updatedMatch),
    );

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
    logger.info(`update league: ${(performance.now() - start).toFixed(2)}ms`);
    logger.info("Done.");
  } catch (error) {
    logger.error(error, `error all league detail update`);
  } finally {
    release("all-league-detail-sync");
  }
};

export { updateLeagueDetail, updateAllLeaguesDetails };
