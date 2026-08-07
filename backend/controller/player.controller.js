import Player from "../models/Player.js";
import PlayerInfo from "../models/PlayerInfo.js";
import User from "../models/User.js";
import getPlayer from "../services/player.service.js";
import { playerInfoMapper } from "../mappers/playerInfoMappers.js";

// follow player
export const followPlayer = async (req, res) => {
  const { player } = req.params;

  try {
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

      playerDoc = await PlayerInfo.create(
        playerInfoMapper(getPlayerFromFotmob),
      );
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
  } catch (error) {
    console.log(`player follow error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in follow player" });
  }
};

// unfollow player
export const unfollowPlayer = async (req, res) => {
  const { player } = req.params;

  try {
    const userId = req.user;

    const playerDoc = await PlayerInfo.findOne({ id: player })
      .select("_id name id")
      .lean();

    if (!playerDoc)
      return res
        .status(404)
        .json({ status: "fail", message: "not found this palyer" });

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
  } catch (error) {
    console.log(`Unfollow error ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in unfollow player" });
  }
};

// get player data with id
export const getPlayerWithId = async (req, res) => {
  const { id } = req.params;

  try {
    let player = await Player.findOne({ id }).lean();

    if (!player) {
      const getPlayerFromFotmob = await getPlayer(id);

      if (!getPlayerFromFotmob)
        return res
          .status(404)
          .json({ status: "fail", message: "not found this player" });

      await PlayerInfo.create(playerInfoMapper(getPlayerFromFotmob));
      player = await Player.create(getPlayerFromFotmob);
    }

    return res.status(200).json({ status: "success", player });
  } catch (error) {
    console.log(`Get player data error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in get player data" });
  }
};

// get player profile

export const getPlayerProfile = async (req, res) => {
  const { id } = req.params;

  try {
    const player = await PlayerInfo.findOne({ id })
      .select("age country id name playerIcon position status team -_id")
      .lean();

    return res.status(200).json({ status: "success", player });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};
