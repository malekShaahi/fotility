import Match from "../models/Match.js";
import MatchDetail from "../models/MatchDetail.js";
import Prediction from "../models/Prediction.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import { redisClient } from "../../../redis/cleint.js";

const MATCH_CACHE_TTL_SECONDS = 30 * 60;

export const getTodayMatche = async () => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select("-_id -__v -apiHash -pageUrl -teams")
    .lean();
};

export const getMatchDetailWithId = async (matchId) => {
  const redisMatchDetailKey = `redis:matchDetail:${matchId}`;
  const cahedMatchDetail = await redisClient.get(redisMatchDetailKey);

  if (cahedMatchDetail) return JSON.parse(cahedMatchDetail);

  const matchDetail = await MatchDetail.findOne({ matchId })
    .select("content general header matchId -_id")
    .lean();

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeamsToMatch(matchDetail);
  const players = await enricher.attachPlayersToTeam(matches);

  await redisClient.setEx(
    redisMatchDetailKey,
    MATCH_CACHE_TTL_SECONDS,
    JSON.stringify(players),
  );

  return players;
};

export const getMathcesWithDate = async (date) => {
  // set time for today
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isNaN(startOfDay.getTime()))
    throw new ApiError(400, "invalid date format");

  // get cahe in redis
  const redisMatchKey = `redis:matchbydate:${startOfDay}`;
  const cahedMatch = await redisClient.get(redisMatchKey);

  if (cahedMatch) return JSON.parse(cahedMatch);

  // find match by date
  const match = await Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select(
      "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
    )
    .lean();
  // set new cahe
  await redisClient.setEx(
    redisMatchKey,
    MATCH_CACHE_TTL_SECONDS,
    JSON.stringify(match),
  );

  // return match data
  return match;
};

export const findLiveMatches = async () => {
  const redisLieveMatchKey = `redis:matches:live`;
  const cahedLiveMatched = await redisClient.get(redisLieveMatchKey);

  if (cahedLiveMatched) return JSON.parse(cahedLiveMatched);

  const match = await Match.find({
    started: true,
    finished: false,
    cancelled: false,
  })
    .select("-_id -__v -apiHash -teams -pageUrl")
    .lean();

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(match);

  await redisClient.setEx(
    redisLieveMatchKey,
    MATCH_CACHE_TTL_SECONDS,
    JSON.stringify(matches),
  );

  return matches;
};

export const checkMatchExists = async (matchId) => {
  const match = await Match.exists({
    matchId,
    cancelled: false,
    finished: false,
    started: false,
  });

  return !!match;
};

export const createOrUpdatePrediction = async ({
  matchId,
  userId,
  homeScore,
  awayScore,
}) => {
  try {
    return Prediction.findOneAndUpdate(
      { matchId, userId },
      { userId, matchId, homeScore, awayScore },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if (error.code === 1100)
      throw new ApiError(409, "You have already predicted this match.");
    throw error;
  }
};

export const getPrediction = async ({ userId, matchId }) => {
  return Prediction.findOne({ userId, matchId })
    .select("homeScore awayScore evaluated -_id")
    .lean();
};
