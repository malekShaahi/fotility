import { useEffect, useRef } from "react";
import { matchesSocket as socket } from "../services/matchesSocket";

export default function useHomeLiveSocket(onUpdate) {
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    function onConnect() {
      socket.emit("join-home-live");
    }

    function onLiveUpdate(data) {
      onUpdateRef.current?.(data);
    }

    if (socket.connected) {
      socket.emit("join-home-live");
    }

    socket.on("connect", onConnect);
    socket.on("live-match-update", onLiveUpdate);

    return () => {
      socket.emit("leave-home-live");
      socket.off("connect", onConnect);
      socket.off("live-match-update", onLiveUpdate);
    };
  }, []);
}
