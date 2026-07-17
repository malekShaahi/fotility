import { Server } from "socket.io";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // ["address"]
      credentials: true,
    },
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error("WebSocekt has not been initialized");

  return io;
};
