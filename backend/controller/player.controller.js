import Player from "../models/Player.js";
import User from "../models/User.js";
import getPlayer from "../services/player.service.js";

// follow player
export const followPlayer = async (req, res) => {
  const { player } = req.params;

  try {
    const userId = req.user;

    let playerDoc = await Player.findOne({ id: player }).select("_id name");

    // if player not exists send request to fotmob for search player
    if (!playerDoc) {
      const getPlayerFromFotmob = await getPlayer(player);
      // if not exists player fotmon return null
      if (!getPlayerFromFotmob)
        return res
          .status(200)
          .json({ status: "success", message: "not found this palyer" });
      // exists player create player on data base
      playerDoc = await Player.create(getPlayerFromFotmob);
    }

    const follow = await Promise.all([
      playerDoc.updateOne({ $addToSet: { followUser: userId._id } }),
      User.findByIdAndUpdate(
        userId._id,
        {
          $addToSet: { players: playerDoc._id },
        },
        { upsert: true, returnDocument: "after" },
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
