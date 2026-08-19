import { useEffect } from "react";
import { initSocket } from "../services/socket";

/**
 * Boots the websocket once the browser is idle, so downloading and parsing
 * socket.io-client never competes with first paint / hydration on slow phones.
 */
export default function SocketProvider({ children }) {
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => initSocket(), {
        timeout: 2000,
      });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(initSocket, 250);
    return () => clearTimeout(t);
  }, []);

  return children;
}
