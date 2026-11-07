import mongoose from "mongoose";
import Player from "../models/Player.js";
import PlayerInfo from "../models/PlayerInfo.js";
import User from "../../user/models/User.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import logger from "../../../config/logger.js";
import { playerInfoMapper } from "../mapper/playerInfoMappers.js";
import { redisClient } from "../../../redis/cleint.js";

const PLAYERS_CACHE_TTL_SECONDS = 3 * 60 * 60;

export const getPlayerById = async (playerId) => {
  const redisPlayerKey = `redis:playerInfo:${playerId}`;
  const cachedPlayer = await redisClient.get(redisPlayerKey);

  if (cachedPlayer) return JSON.parse(cachedPlayer);

  let playerDoc = await PlayerInfo.findOne({ id: playerId });

  if (!playerDoc) {
    const getPlayerFromFotmob = await getPlayer(playerId);

    if (!getPlayerFromFotmob)
      throw new ApiError(404, "The requested player was not found.");

    await Player.create(getPlayerFromFotmob.data[0]);
    playerDoc = await PlayerInfo.create(
      playerInfoMapper(getPlayerFromFotmob.data[0]),
    );
  }

  await redisClient.setEx(
    redisPlayerKey,
    PLAYERS_CACHE_TTL_SECONDS,
    JSON.stringify(playerDoc),
  );

  return playerDoc;
};

export const getPlayerDetailById = async (playerId) => {
  const redisPlayerKey = `redis:player:${playerId}`;

  const cachedPlayer = await redisClient.get(redisPlayerKey);

  if (cachedPlayer) return JSON.parse(cachedPlayer);

  let playerDoc = await Player.findOne({ id: playerId }).lean();

  if (!playerDoc) {
    const getPlayerFromFotmob = await getPlayer(playerId);

    if (!getPlayerFromFotmob)
      throw new ApiError(404, "The requested player was not found.");

    await PlayerInfo.create(playerInfoMapper(getPlayerFromFotmob.data[0]));
    playerDoc = await Player.create(getPlayerFromFotmob.data[0]);
  }

  await redisClient.setEx(
    redisPlayerKey,
    PLAYERS_CACHE_TTL_SECONDS,
    JSON.stringify(playerDoc),
  );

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
