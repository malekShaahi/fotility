import Team from "../../teams/models/Team.js";
import Match from "../../matches/models/Match.js";
import Player from "../../players/models/Player.js";
import UserChallenege from "../models/UserChallenege.js";
import { getTodayChallenges } from "../services/challeange.service.js";
import { recordActivity } from "../services/activity.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

const targetResolveerts = {
  team_view: (id) => Team.exists({ "details.id": id }),
  player_view: (id) => Player.exists({ id }),
  match_view: (id) => Match.exists({ matchId: id.toString() }),
};

export const todayChallenegs = catchAsync(async (req, res) => {
  const challenges = await getTodayChallenges();

  if (!challenges.length)
    throw new ApiError(400, "Issue with creating today's challenges");

  return res.status(200).json({ status: "success", challenges });
});

export const activity = catchAsync(async (req, res) => {
  const { type, targetId } = req.body;
  const userId = req.user;

  if (!type || !targetId)
    throw new ApiError(400, "type and targetId are required");

  const resolve = targetResolveerts[type];

  if (!resolve) throw new ApiError(400, "Invalid activity type");

  const exists = await resolve(targetId);

  if (!exists) throw new ApiError(400, "Invalid targetId");

  const activitySend = await recordActivity(userId._id, type, targetId);

  const sendResponse =
    activitySend === undefined
      ? "This route has already been viewed, or there is no challenge currently in progress."
      : activitySend;

  return res.status(200).json({ status: "success", sendResponse });
});

export const todayCompletedChallenges = catchAsync(async (req, res) => {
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
});
