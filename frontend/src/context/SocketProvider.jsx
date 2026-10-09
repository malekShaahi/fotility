import { useEffect } from "react";
import { initMatchesSocket } from "../services/matchesSocket";

/**
 * Boots the public `/matches` websocket once the browser is idle, so
 * downloading and parsing socket.io-client never competes with first paint /
 * hydration on slow phones. It works for guests too: no auth involved.
 *
 * The `/profile` socket is NOT started here; AuthContext owns it.
 */
export default function SocketProvider({ children }) {
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => initMatchesSocket(), {
        timeout: 2000,
      });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(initMatchesSocket, 250);
    return () => clearTimeout(t);
  }, []);

  return children;
}
