import Player from "../models/Player.js";
import PlayerInfo from "../models/PlayerInfo.js";
import User from "../../user/models/User.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import { playerInfoMapper } from "../mapper/playerInfoMappers.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

// follow player
export const followPlayer = catchAsync(async (req, res) => {
  const { player } = req.params;

  const userId = req.user;

  let playerDoc = await PlayerInfo.findOne({ id: player })
    .select("_id name id")
    .lean();

  // if player not exists send request to fotmob for search player
  if (!playerDoc) {
    const getPlayerFromFotmob = await getPlayer(player);
    // if not exists player fotmon return null
    if (!getPlayerFromFotmob)
      return res
        .status(200)
        .json({ status: "success", message: "not found this palyer" });
    // exists player create player on data base
    await Player.create(getPlayerFromFotmob);

    playerDoc = await PlayerInfo.create(playerInfoMapper(getPlayerFromFotmob));
  }

  await Promise.all([
    Player.findOneAndUpdate(
      { id: playerDoc.id },
      {
        $addToSet: { followUser: userId._id },
      },
    ),
    User.findByIdAndUpdate(
      userId._id,
      {
        $addToSet: { players: playerDoc._id },
      },
      { returnDocument: "after" },
    ),
  ]);

  return res.status(200).json({
    status: "success",
    message: `player ${playerDoc.name} followed`,
  });
});

// unfollow player
export const unfollowPlayer = catchAsync(async (req, res) => {
  const { player } = req.params;

  const userId = req.user;

  const playerDoc = await PlayerInfo.findOne({ id: player })
    .select("_id name id")
    .lean();

  if (!playerDoc) throw new ApiError(404, "not found this palyer");

  await Promise.all([
    Player.findOneAndUpdate(
      { id: playerDoc.id },
      { $pull: { followUser: userId._id } },
    ),
    User.findByIdAndUpdate(userId._id, {
      $pull: { players: playerDoc._id },
    }),
  ]);

  return res.status(200).json({
    status: "success",
    message: `${playerDoc.name} unfollowed`,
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
