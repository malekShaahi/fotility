import Match from "../models/Match.js";
import { extractMatches } from "../mappers/matchMappers.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import logger from "../../../config/logger.js";
import { redisClient } from "../../../redis/cleint.js";

const MATCH_CACHE_TTL_SECONDS = 30 * 60;

export const updateMatchData = async (apiData, leagueId, season) => {
  // logic of extact api data
  const matches = extractMatches(apiData, leagueId, season);

  // if api retrun matches save matches in database
  if (matches.length) {
    const bulkOps = matches.map((match) => ({
      updateOne: {
        filter: { leagueId: match.leagueId, matchId: match.matchId }, // ترکیبی
        update: { $set: match },
        upsert: true,
      },
    }));

    try {
      await Match.bulkWrite(bulkOps, { ordered: false });
    } catch (err) {
      logger.error(err, `Some matches failed for league ${leagueId}:`);
    }
  }

  //  send updated cache for client

  return matches;
};

export const refreshMatchCaches = async () => {
  // set time for today
  const startOfDay = new Date(Date.now());
  startOfDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // redis keys
  const redisMatchKey = `redis:matchbydate:${startOfDay}`;

  // find updated match today
  const updatedMatch = await Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select(
      "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
    )
    .lean();

  // update cache and sync data on cache

  await redisClient.setEx(
    redisMatchKey,
    MATCH_CACHE_TTL_SECONDS,
    JSON.stringify(updatedMatch),
  );
};

export const refreshLiveCahe = async () => {
  // redis keys
  const redisLiveMatchKey = `redis:matches:live`;

  // find live matches
  const liveMatches = await Match.find({
    started: true,
    finished: false,
    cancelled: false,
  }).lean();

  // get name of matches
  const enricher = new MatchDataEnricher();
  const matchesEnricher = await enricher.attachTeams(liveMatches);

  await redisClient.setEx(
    redisLiveMatchKey,
    MATCH_CACHE_TTL_SECONDS,
    JSON.stringify(matchesEnricher),
  );

  // say server update is exists for publish for clients
  await redisClient.publish("live:matches", "updated");
};
