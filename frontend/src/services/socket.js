import { io } from "socket.io-client";

export const socket = io("http://localhost:3000", {
  // autoConnect: false,
  transports: ["websocket"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
