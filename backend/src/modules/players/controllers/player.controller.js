import Player from "../models/Player.js";
import {
  followPlayer,
  unfollowPlayer,
  getPlayerById,
  getPlayerProfileById,
} from "../services/player.service.js";
import PlayerInfo from "../models/PlayerInfo.js";
import User from "../../user/models/User.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import { playerInfoMapper } from "../mapper/playerInfoMappers.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

// follow player
export const followPlayerController = catchAsync(async (req, res) => {
  const { player } = req.params;

  const user = req.user;

  await followPlayer(player, user._id);

  return res.status(200).json({
    status: "success",
    message: `player ${player} followed`,
  });
});

// unfollow player
export const unfollowPlayerController = catchAsync(async (req, res) => {
  const { player } = req.params;

  const user = req.user;

  await unfollowPlayer(user._id, player);

  return res.status(200).json({
    status: "success",
    message: `player ${player} unfollowed`,
  });
});

// get player data with id
export const getPlayerWithId = catchAsync(async (req, res) => {
  const { id } = req.params;

  const player = await getPlayerById(id);

  return res.status(200).json({ status: "success", player });
});

// get player profile

export const getPlayerProfile = catchAsync(async (req, res) => {
  const { id } = req.params;

  const player = await getPlayerProfileById(id);

  return res.status(200).json({ status: "success", player });
});
