import { Server } from "socket.io";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      // origin: ["http://localhost:5173", "http://localhost:5174"], // ["address"]
      origin: "*",
      credentials: true,
    },
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error("WebSocekt has not been initialized");

  return io;
};
