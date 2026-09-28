import Match from "../models/Match.js";
import MatchDetail from "../models/MatchDetail.js";
import Prediction from "../models/Prediction.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";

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
  return MatchDetail.findOne({ matchId })
    .select("content general header matchId -_id")
    .lean();
};

export const getMathcesWithDate = (date) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isNaN(startOfDay.getTime()))
    throw new ApiError(400, "invalid date format");

  return Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select(
      "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
    )
    .lean();
};

export const findLiveMatches = () => {
  return Match.find({
    started: true,
    finished: false,
    cancelled: false,
  })
    .select("-_id -__v -apiHash -teams -pageUrl")
    .lean();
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
