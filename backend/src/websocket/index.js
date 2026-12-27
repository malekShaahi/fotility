import { Server } from "socket.io";
import { authenticateSocket } from "../core/middlewares/websocket.js";
import config from "../config/config.js";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: config.cors.origins,
      credentials: true,
    },
  });

  authenticateSocket(io);

  return io;
};

export const getIO = () => {
  if (!io) throw new Error("WebSocekt has not been initialized");

  return io;
};
