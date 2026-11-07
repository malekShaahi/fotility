import { createClient } from "redis";
import config from "../config/config.js";
import logger from "../config/logger.js";

const redisUrl = config.redis.url;

export const redisClient = createClient({ url: redisUrl });

redisClient.on("connect", () => {
  logger.info("Redis clent connected");
});

redisClient.on("ready", () => {
  logger.info("Redis clent ready");
});

redisClient.on("error", (error) => {
  logger.error("Redis client error", error);
});

redisClient.on("end", () => {
  logger.info("Redis client connected closed");
});

export async function connectRedis() {
  if (!redisClient.isOpen) await redisClient.connect();

  const pong = await redisClient.ping();
  logger.info(`redis ping response: ${pong}`);
}

export async function disconnectRedis() {
  if (redisClient.isOpen) await redisClient.quit();
}
