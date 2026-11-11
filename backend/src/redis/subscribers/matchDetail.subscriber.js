import { redisClient, redisSubscriber } from "../cleint.js";
import { getIO } from "../../websocket/index.js";
import MatchDataEnricher from "../../core/utils/MatchDataEnricher.js";
import logger from "../../config/logger.js";

export const subscribeMatchDetails = async () => {
  await redisSubscriber.subscribe("live:match:details", async (message) => {
    try {
      const { matchId } = JSON.parse(message);
      const cacheKey = `redis:matchDetail:${matchId}`;
      const cachedData = await redisClient.get(cacheKey);

      if (!cachedData) return;

      const detail = JSON.parse(cachedData);
      const enricher = new MatchDataEnricher();

      const matches = await enricher.attachTeamsToMatch(detail);
      const players = await enricher.attachPlayersToTeam(matches);

      getIO()
        .of("/matches")
        .to(`match:${matchId}`)
        .emit("match-update", players);
    } catch (error) {
      logger.error(error, "Match subscriber error");
    }
    logger.info("Match detail subscriber started");
  });
};
