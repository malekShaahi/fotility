import { matchesSocket as socket } from "./matchesSocket";

export const socketEvents = {
  joinMatch(matchId) {
    socket.emit("join-match", matchId);
  },

  leaveMatch(matchId) {
    socket.emit("leave-match", matchId);
  },

  emit(event, payload) {
    socket.emit(event, payload);
  },
};
