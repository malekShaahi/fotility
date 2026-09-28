import Player from "../models/Player.js";
import { followPlayer, unfollowPlayer } from "../services/player.service.js";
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

  let player = await Player.findOne({ id }).lean();

  if (!player) {
    const getPlayerFromFotmob = await getPlayer(id);

    if (!getPlayerFromFotmob) throw new ApiError(404, "not found this player");

    await PlayerInfo.create(playerInfoMapper(getPlayerFromFotmob));
    player = await Player.create(getPlayerFromFotmob);
  }

  return res.status(200).json({ status: "success", player });
});

// get player profile

export const getPlayerProfile = catchAsync(async (req, res) => {
  const { id } = req.params;

  const player = await PlayerInfo.findOne({ id })
    .select("age country id name playerIcon position status team -_id")
    .lean();

  return res.status(200).json({ status: "success", player });
});
