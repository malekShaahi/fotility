import mongoose from "mongoose";
import Player from "../models/Player.js";
import PlayerInfo from "../models/PlayerInfo.js";
import User from "../../user/models/User.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import logger from "../../../config/logger.js";
import { playerInfoMapper } from "../mapper/playerInfoMappers.js";

export const getPlayerById = async (playerId) => {
  let playerDoc = await PlayerInfo.findOne({ id: playerId });

  if (!playerDoc) {
    const getPlayerFromFotmob = await getPlayer(playerId);

    if (!getPlayerFromFotmob)
      throw new ApiError(404, "The requested player was not found.");

    await Player.create(getPlayerFromFotmob);
    playerDoc = await PlayerInfo.create(
      playerInfoMapper(getPlayerFromFotmob.data[0]),
    );
  }

  return playerDoc;
};

export const getPlayerProfileById = async (playerId) => {
  let playerDoc = await PlayerInfo.findOne({ id: playerId })
    .select("age country id name playerIcon position status team -_id")
    .lean();

  if (!playerDoc) {
    const getPlayerFromFotmob = await getPlayer(playerId);

    if (!getPlayerFromFotmob)
      throw new ApiError(404, "The requested player was not found.");

    await Player.create(getPlayerFromFotmob);
    playerDoc = await PlayerInfo.create(
      playerInfoMapper(getPlayerFromFotmob.data[0]),
    );
  }

  return playerDoc;
};

export const followPlayer = async (playerId, userId) => {
  let transactionStarted = false;
  const session = await mongoose.startSession();

  try {
    const player = await getPlayerById(playerId);
    if (!player) throw new ApiError(404, "Not found this player");

    session.startTransaction();
    transactionStarted = true;

    await Player.findOneAndUpdate(
      { id: playerId },
      { $addToSet: { followUser: userId } },
      { session, returnDocument: "after" },
    );
    await User.findByIdAndUpdate(
      userId,
      {
        $addToSet: { players: player._id },
      },
      { session },
    );

    await session.commitTransaction();
  } catch (error) {
    if (transactionStarted) await session.abortTransaction();
    logger.error(error.message);
    throw error;
  } finally {
    session.endSession();
  }
};

export const unfollowPlayer = async (userId, playerId) => {
  let transactionStarted = false;
  const session = await mongoose.startSession();

  try {
    const checkPlayer = await PlayerInfo.findOne({ id: playerId }).lean();

    if (!checkPlayer) throw new ApiError(404, "This player was not found.");

    session.startTransaction();
    transactionStarted = true;

    await User.findByIdAndUpdate(
      userId,
      {
        $pull: { players: checkPlayer._id },
      },
      { session },
    );

    await Player.findOneAndUpdate(
      { id: playerId },
      { $pull: { followUser: userId } },
      { session, returnDocument: "after" },
    );

    await session.commitTransaction();
  } catch (error) {
    if (transactionStarted) await session.abortTransaction();

    logger.error(error);

    throw error;
  } finally {
    session.endSession();
  }
};
