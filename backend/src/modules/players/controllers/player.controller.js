import {
  followPlayer,
  unfollowPlayer,
  getPlayerById,
  getPlayerDetailById,
} from "../services/player.service.js";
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

  const player = await getPlayerDetailById(id);
  res.set("Cache-Control", "public, max-age=15");
  return res.status(200).json({ status: "success", player });
});

// get player profile

export const getPlayerProfile = catchAsync(async (req, res) => {
  const { id } = req.params;

  const player = await getPlayerById(id);
  res.set("Cache-Control", "public, max-age=15");
  return res.status(200).json({ status: "success", player });
});
