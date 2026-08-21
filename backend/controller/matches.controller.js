import Match from "../models/Match.js";
import MatchDetail from "../models/MatchDetail.js";
import Prediction from "../models/Prediction.js";
import { getTeamData, getTeamDataObject } from "../utils/teamMap.js";
import { getPlayers } from "../utils/playerMap.js";

export const getAllTodayMatch = async (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const tomorrow = new Date(startOfDay);
  tomorrow.setDate(tomorrow.getDate() + 1);
  try {
    const todayMatches = await Match.find({
      utcTime: { $gte: startOfDay, $lte: tomorrow },
    })
      .select("-_id -__v -apiHash -pageUrl -teams")
      .lean();

    if (!todayMatches.length)
      return res
        .status(200)
        .json({ status: "fail", message: "not found any match for today" });

    const matchesWithTeams = await getTeamData(todayMatches);

    return res
      .status(200)
      .json({ status: "success", todayMatches: matchesWithTeams });
  } catch (error) {
    console.log(`get today match error ${error}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

export const getMatchDetail = async (req, res) => {
  try {
    const matchId = req.params.id;

    const MatchDetailData = await MatchDetail.findOne({ matchId })
      .select("content general header matchId -_id")
      .lean();

    if (!MatchDetailData)
      return res
        .status(200)
        .json({ status: "fail", message: "not found any match with this id" });

    const matchesWithTeams = await getTeamDataObject(MatchDetailData);
    const matchPlayers = await getPlayers(matchesWithTeams);

    return res
      .status(200)
      .json({ status: "success", MatchDetailData: matchPlayers });
  } catch (error) {
    console.log(`get match detail error ${error}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

export const getMatchWithDate = async (req, res) => {
  try {
    const { date } = req.query;

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const tomorrow = new Date(startOfDay);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (isNaN(startOfDay.getTime()))
      return res.status(400).json({
        status: "fail",
        message: "invalid date format",
      });

    const matchData = await Match.find({
      utcTime: { $gte: startOfDay, $lte: tomorrow },
    })
      .select(
        "awayTeam cancelled finished homeTeam leagueId liveTime matchId scoreStr started statusLong statusShort -_id utcTime",
      )
      .lean();

    const matchesWithTeams = await getTeamData(matchData);

    return res
      .status(200)
      .json({ status: "success", matchData: matchesWithTeams });
  } catch (error) {
    console.log(`get match by date error ${error}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

export const liveMatches = async (req, res) => {
  try {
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

    const matchesWithTeams = await getTeamData(liveMatches);

    return res
      .status(200)
      .json({ status: "success", liveMatches: matchesWithTeams });
  } catch (error) {
    console.error(`Live Match Error ${error.message}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

// Prediction logic
export const predictionCreateMatch = async (req, res) => {
  try {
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
      return res.status(400).json({
        status: "fail",
        message: "Scores must be non-negative integers.",
      });

    const match = await Match.findOne({ matchId }).lean();

    if (!match || match.started || match.cancelled || match.finished)
      return res.status(400).json({
        status: "fail",
        message: "This game was not found or has already started.",
      });

    // await Prediction.create({
    //   userId,
    //   awayScore,
    //   homeScore,
    //   matchId,
    // });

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

    return res.status(201).json({
      status: "success",
      message: "Your prediction has been successfully recorded.",
    });
  } catch (error) {
    console.log(`Prediction match create error: ${error.message}`);

    if (error.code === 11000) {
      return res.status(409).json({
        status: "fail",
        message: "You have already predicted this match.",
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

export const getPredictionMatch = async (req, res) => {
  try {
    const userId = req.user;
    const { id } = req.params;

    const prediction = await Prediction.findOne({ userId, matchId: id })
      .select("homeScore awayScore evaluated -_id")
      .lean();

    if (!prediction)
      return res.status(400).json({
        status: "fail",
        message: "This user or match ID was not found.",
      });

    return res.status(200).json({ status: "success", prediction });
  } catch (error) {
    console.log(`Prediction match create error: ${error.message}`);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};
