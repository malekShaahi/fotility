import Match from "../models/Match.js";
import MatchDetail from "../models/MatchDetail.js";
import Prediction from "../models/Prediction.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const getAllTodayMatch = catchAsync(async (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayMatches = await Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select("-_id -__v -apiHash -pageUrl -teams")
    .lean();

  if (!todayMatches.length)
    return res
      .status(200)
      .json({ status: "fail", message: "not found any match for today" });

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(todayMatches);

  return res.status(200).json({ status: "success", todayMatches: matches });
});

export const getMatchDetail = catchAsync(async (req, res) => {
  const matchId = req.params.id;

  const MatchDetailData = await MatchDetail.findOne({ matchId })
    .select("content general header matchId -_id")
    .lean();

  if (!MatchDetailData)
    return res
      .status(200)
      .json({ status: "fail", message: "not found any match with this id" });

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeamsToMatch(MatchDetailData);
  const players = await enricher.attachPlayersToTeam(matches);

  return res.status(200).json({ status: "success", MatchDetailData: players });
});

export const getMatchWithDate = catchAsync(async (req, res) => {
  const { date } = req.query;

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isNaN(startOfDay.getTime()))
    throw new ApiError(400, "invalid date format");

  const matchData = await Match.find({
    utcTime: { $gte: startOfDay, $lte: tomorrow },
  })
    .select(
      "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
    )
    .lean();

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(matchData);

  return res.status(200).json({ status: "success", matchData: matches });
});

export const liveMatches = catchAsync(async (req, res) => {
  const liveMatches = await Match.find({
    started: true,
    finished: false,
    cancelled: false,
  })
    .select("-_id -__v -apiHash -teams -pageUrl")
    .lean();

  if (!liveMatches.length)
    return res
      .status(200)
      .json({ status: "fail", message: "no found any liveMatch" });

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(liveMatches);

  return res.status(200).json({ status: "success", liveMatches: matches });
});

// Prediction logic
export const predictionCreateMatch = catchAsync(async (req, res) => {
  const userId = req.user;
  const { homeScore, awayScore, matchId } = req.body;

  if (
    homeScore === undefined ||
    homeScore === null ||
    awayScore === undefined ||
    awayScore === null ||
    !Number.isInteger(homeScore) ||
    !Number.isInteger(awayScore) ||
    homeScore < 0 ||
    awayScore < 0
  )
    throw new ApiError(400, "Scores must be non-negative integers.");

  const match = await Match.findOne({ matchId }).lean();

  if (!match || match.started || match.cancelled || match.finished)
    throw new ApiError(400, "This game was not found or has already started.");

  // await Prediction.create({
  //   userId,
  //   awayScore,
  //   homeScore,
  //   matchId,
  // });

  try {
    await Prediction.findOneAndUpdate(
      { matchId, userId: userId.id },
      {
        userId: userId.id,
        matchId,
        homeScore,
        awayScore,
      },
      {
        upsert: true,
        returnDocument: "after",
      },
    );
  } catch (error) {
    if (error.code === 11000)
      throw new ApiError(409, "You have already predicted this match.");

    throw error;
  }

  return res.status(201).json({
    status: "success",
    message: "Your prediction has been successfully recorded.",
  });
});

export const getPredictionMatch = catchAsync(async (req, res) => {
  const userId = req.user;
  const { id } = req.params;

  const prediction = await Prediction.findOne({ userId, matchId: id })
    .select("homeScore awayScore evaluated -_id")
    .lean();

  if (!prediction)
    throw new ApiError(400, "This user or match ID was not found.");

  return res.status(200).json({ status: "success", prediction });
});
