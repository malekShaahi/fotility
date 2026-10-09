import { useEffect, useRef } from "react";
import { matchesSocket as socket } from "../services/matchesSocket";
import { socketEvents } from "../services/socketEvents";

export default function useMatchSocket(matchId, onUpdate) {
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!matchId) return;

    if (socket.connected) {
      socketEvents.joinMatch(matchId);
    }

    function onConnect() {
      socketEvents.joinMatch(matchId);
    }

    function onMatchUpdate(data) {
      onUpdateRef.current?.(data);
    }

    socket.on("connect", onConnect);
    socket.on("match-update", onMatchUpdate);

    return () => {
      socketEvents.leaveMatch(matchId);
      socket.off("connect", onConnect);
      socket.off("match-update", onMatchUpdate);
    };
  }, [matchId]);
}
