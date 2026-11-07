import pLimit from "p-limit";
import Player from "../models/Player.js";
import { updatePlayerDetails } from "../sync/playerDetail.sync.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import logger from "../../../config/logger.js";
import { redisClient } from "../../../redis/cleint.js";

const limit = pLimit(20);

export const updatePlayersOnEndMatch = async (players) => {
  logger.info("started update players");
  const playerIds = [...new Set(players)];

  const results = await Promise.allSettled(
    playerIds.map((playerId) => limit(() => getPlayer(playerId))),
  );

  const playersData = results
    .filter((r) => r.status === "fulfilled" && r.value?.data?.[0]?.id)
    .map((r) => r.value);

  const operations = playersData.map((player) => ({
    updateOne: {
      filter: {
        id: player.data[0].id,
      },
      update: {
        $set: {
          recentMatches: player?.data[0]?.recentMatches,
          positionDescription: player?.data[0]?.positionDescription,
          nextMatch: player?.data[0]?.nextMatch,
          careerHistory: player?.data[0]?.careerHistory,
        },
      },
      upsert: false,
    },
  }));

  if (!operations.length) {
    logger.warn("no valid players to update");
    return;
  }

  const failedResults = results.filter((r) => r.status === "rejected");

  if (failedResults.length > 0) {
    logger.warn(
      { failedCount: failedResults.length },
      "Some team requests failed",
    );
  }

  const result = await Player.bulkWrite(operations);

  await redisClient.del(
    ...playersData.map((player) => `redis:player:${player.data[0].id}`),
  );

  logger.info(
    {
      requested: playerIds.length,
      received: playersData.length,
      modified: result.modifiedCount,
      failed: failedResults.length,
    },
    "Finished updating players",
  );
};
