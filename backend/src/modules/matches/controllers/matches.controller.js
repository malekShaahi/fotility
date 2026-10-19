import Match from "../models/Match.js";
import {
  getTodayMatche,
  getMatchDetailWithId,
  getMathcesWithDate,
  findLiveMatches,
  checkMatchExists,
  createOrUpdatePrediction,
  getPrediction,
} from "../services/matches.service.js";
import MatchDetail from "../models/MatchDetail.js";
import Prediction from "../models/Prediction.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const getAllTodayMatch = catchAsync(async (req, res) => {
  const todayMatches = await getTodayMatche();

  if (!todayMatches.length)
    return res
      .status(404)
      .json({ status: "fail", message: "not found any match for today" });

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(todayMatches);
  res.set("Cache-Control", "public, max-age=15");
  return res.status(200).json({ status: "success", todayMatches: matches });
});

export const getMatchDetail = catchAsync(async (req, res) => {
  const matchId = req.params.id;

  const MatchDetailData = await getMatchDetailWithId(matchId);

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

  const matchData = await getMathcesWithDate(date);

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(matchData);

  return res.status(200).json({ status: "success", matchData: matches });
});

export const liveMatches = catchAsync(async (req, res) => {
  const liveMatches = await findLiveMatches();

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
  const user = req.user;
  const { homeScore, awayScore, matchId } = req.body;

  const match = await checkMatchExists(matchId);

  if (!match)
    throw new ApiError(400, "This match is not available for prediction.");

  await createOrUpdatePrediction({
    userId: user._id,
    awayScore,
    homeScore,
    matchId,
  });

  return res.status(201).json({
    status: "success",
    message: "Your prediction has been successfully recorded.",
  });
});

export const getPredictionMatch = catchAsync(async (req, res) => {
  const user = req.user;
  const { id } = req.params;

  const prediction = await getPrediction({ userId: user._id, matchId: id });

  if (!prediction)
    throw new ApiError(400, "This user or match ID was not found.");
  return res.status(200).json({ status: "success", prediction });
});
