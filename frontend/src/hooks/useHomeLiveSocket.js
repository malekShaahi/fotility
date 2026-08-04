import { useEffect } from "react";
import { socket } from "../services/socket";

export default function useHomeLiveSocket(onUpdate) {
  useEffect(() => {
    function onConnect() {
      socket.emit("join-home-live");
    }
    function onLiveUpdate(data) {
      // console.log(data);
      onUpdate(data);
    }
    if (socket.connected) {
      // console.log(socket.id);

      socket.emit("join-home-live");
    }

    socket.on("connect", onConnect);
    socket.on("live-match-update", onLiveUpdate);

    return () => {
      socket.emit("leave-home-live");
      socket.off("connect", onConnect);
      socket.off("live-match-update", onLiveUpdate);
    };
  }, [onUpdate]);
}
