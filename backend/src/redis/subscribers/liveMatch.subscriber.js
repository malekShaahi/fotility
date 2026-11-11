import { redisClient, redisSubscriber } from "../cleint.js";
import { getIO } from "../../websocket/index.js";
import logger from "../../config/logger.js";

export const subscribeMatchLive = async () => {
  await redisSubscriber.subscribe("live:matches", async () => {
    try {
      const redisKey = "redis:matches:live";
      const cachedMatches = await redisClient.get(redisKey);

      if (!cachedMatches) return;

      const detail = JSON.parse(cachedMatches);

      getIO().of("/matches").to("home-live").emit("live-match-update", detail);
    } catch (error) {
      logger.error(error, "Live Match SUB Error");
    }

    logger.info("Match live subscriber started");
  });
};
