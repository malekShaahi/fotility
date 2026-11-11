import { redisClient } from "../../redis/cleint.js";
import ApiError from "../errors/ApiError.js";
import logger from "../../config/logger.js";

const RATE_LIMIT_WINDOW_SECONDS = 60;
const RATE_LIMIT_MAX_REQUESTS = 300;

export const matchRateLimiter = async (req, res, next) => {
  try {
    const ip = req.ip || "unknown";
    const rateLimiterKey = `rate_limit:match:${ip}`;

    const requestCount = await redisClient.incr(rateLimiterKey);

    if (requestCount === 1)
      await redisClient.expire(rateLimiterKey, RATE_LIMIT_WINDOW_SECONDS);

    res.setHeader("X-RateLimit-Limit", RATE_LIMIT_MAX_REQUESTS);
    res.setHeader(
      "X-RateLimit-Remaining",
      Math.max(0, RATE_LIMIT_MAX_REQUESTS - requestCount),
    );

    if (requestCount > RATE_LIMIT_MAX_REQUESTS)
      throw new ApiError(429, "Too many requests. Please try again later");

    next();
  } catch (error) {
    logger.error(error);

    next(error);
  }
};
