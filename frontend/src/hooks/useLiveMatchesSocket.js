import { useEffect, useRef } from "react";
import { matchesSocket as socket } from "../services/matchesSocket";

/**
 * Subscribes to the global "live matches" websocket room.
 *
 * The backend pushes the full list of currently-live matches to every client
 * that joins the `home-live` room (the room is shared by the Home hero and the
 * dedicated Live page — both views want the exact same payload, so they share
 * the same room). The payload is forwarded to the supplied `onUpdate` callback
 * as-is; mapping/validation is the caller's responsibility.
 *
 * The callback is stored in a ref so consumers can pass a fresh closure on
 * every render without triggering a socket re-subscribe.
 */
export default function useLiveMatchesSocket(onUpdate) {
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
