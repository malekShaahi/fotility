import { useEffect } from "react";
import { socket } from "../services/socket";

export default function SocketProvider({ children }) {
  useEffect(() => {
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, []);

  return children;
}
