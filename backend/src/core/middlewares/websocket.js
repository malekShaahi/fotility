import jwt from "jsonwebtoken";
import config from "../../config/config.js";
import { getIO } from "../../websocket/index.js";

export const authenticateSocket = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.jwt;

    if (!token) return next();

    try {
      const userId = jwt.verify(token, config.jwt.secret);
      socket.data.userId = userId.userId;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });
};
