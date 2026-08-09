import Team from "../models/Team.js";
import Match from "../models/Match.js";
import Player from "../models/Player.js";
import UserChallenege from "../models/UserChallenege.js";
import { getTodayChallenges } from "../services/challeange.service.js";
import { recordActivity } from "../services/activity.service.js";

const targetResolveerts = {
  team_view: (id) => Team.exists({ "details.id": id }),
  player_view: (id) => Player.exists({ id }),
  match_view: (id) => Match.exists({ matchId: id.toString() }),
};

export const todayChallenegs = async (req, res) => {
  try {
    const challenges = await getTodayChallenges();

    if (!challenges.length)
      return res.status(400).status({
        status: "fail",
        message: "Issue with creating today's challenges",
      });

    return res.status(200).json({ status: "success", challenges });
  } catch (error) {
    console.log(`Today challenge error ${error.message}`);
    return res.status(500).json({ status: "error", mesasge: error.mesasge });
  }
};

export const activity = async (req, res) => {
  const { type, targetId } = req.body;
  try {
    const userId = req.user;

    if (!type || !targetId)
      return res
        .status(400)
        .json({ status: "fail", mesasge: "type and targetId are required" });

    const resolve = targetResolveerts[type];

    if (!resolve)
      return res
        .status(400)
        .json({ status: "fail", message: "Invalid activity type" });

    const exists = await resolve(targetId);

    if (!exists)
      return res
        .status(400)
        .json({ status: "fail", message: "Invalid targetId" });

    const activitySend = await recordActivity(userId._id, type, targetId);

    const sendResponse =
      activitySend === undefined
        ? "This route has already been viewed, or there is no challenge currently in progress."
        : activitySend;

    return res.status(200).json({ status: "success", sendResponse });
  } catch (error) {
    console.log(`Revierce activity error ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "Internal server error" });
  }
};

export const todayCompletedChallenges = async (req, res) => {
  try {
    const userId = req.user;

    const startTime = new Date();
    startTime.setHours(0, 0, 0, 0);
    const tomorrow = new Date(startTime);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const userChallenges = await UserChallenege.find({
      userId: userId._id,
      createdAt: { $gte: startTime, $lt: tomorrow },
    })
      .select("completed completedAt progress -_id")
      .populate("challengeId", "type target rewardXp date -_id");

    if (!userChallenges.length)
      return res.status(200).json({
        status: "success",
        message: "You have not completed or started a challenge.",
      });

    return res.status(200).json({ status: "success", userChallenges });
  } catch (error) {
    console.log(`Challenge error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "Problem retrieving challenges" });
  }
};
