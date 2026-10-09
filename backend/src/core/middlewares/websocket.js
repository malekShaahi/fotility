import jwt from "jsonwebtoken";
import { getUserById } from "../../modules/user/services/user.service.js";
import config from "../../config/config.js";
import { getIO } from "../../websocket/index.js";
import hashToken from "../utils/crateHash.js";
import User from "../../modules/user/models/User.js";
import logger from "../../config/logger.js";

export const authenticateSocket = (io) => {
  io.of("/profile").use(async (socket, next) => {
    const token = socket.handshake.auth.jwt;

    if (!token) return next(new Error("invalid token"));

    try {
      const userId = jwt.verify(token, config.jwt.secret);
      socket.data.userId = userId.userId;

      const hashedToken = await hashToken(token);

      const user = await User.findOne(
        { "sessions.tokenHash": hashedToken, _id: userId.userId },
        { "sessions.$": 1 },
      );
      if (!user) return next(new Error("this user not exists "));

      const sessionId = user?.sessions?.[0]?._id;
      socket.data.sessionId = sessionId;

      next();
    } catch (error) {
      logger.error({
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
      next(new Error("Invalid token"));
    }
  });

  io.of("/admin").use(async (socket, next) => {
    const token = socket.handshake.auth.jwt;

    if (!token) return next(new Error("Unauthorized"));

    try {
      const decode = jwt.verify(token, config.jwt.secret);

      const user = await getUserById(decode.userId, { select: "role" });

      if (!user) return next(new Error("not found this user"));

      if (user.role !== "admin") return next(new Error("user is no't admin"));

      socket.data.userId = decode.userId;

      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });
};
