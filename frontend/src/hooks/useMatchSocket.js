import { useEffect } from "react";
import { socket } from "../services/socket";
import { socketEvents } from "../services/socketEvents";

export default function useMatchSocket(matchId, onUpdate) {
  useEffect(() => {
    if (!matchId) return;

    if (socket.connected) {
      socketEvents.joinMatch(matchId);
    }

    function onConnect() {
      socketEvents.joinMatch(matchId);
    }

    function onMatchUpdate(data) {
      console.log("🔥 RECEIVED FROM WS:", data);
      onUpdate(data);
    }

    socket.on("connect", onConnect);
    socket.on("match-update", onMatchUpdate);

    return () => {
      socketEvents.leaveMatch(matchId);

      socket.off("connect", onConnect);
      socket.off("match-update", onMatchUpdate);
    };
  }, [matchId, onUpdate]);
}
