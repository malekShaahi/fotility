import jwt from "jsonwebtoken";
import { getUserById } from "../../modules/user/services/user.service.js";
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
