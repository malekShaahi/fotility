import { io } from "socket.io-client";

// Resolve the backend origin from the environment instead of hardcoding it.
// Falls back to the page origin (reverse-proxy / preview) when the API base is
// a local address but the page itself is served from a public host.
const apiBase = import.meta.env.VITE_API_BASE_URL || "";
const isLocalHost = (u) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(u);

let origin = "";
try {
  origin = apiBase ? new URL(apiBase).origin : "";
} catch {
  origin = "";
}

const pageOrigin = typeof window !== "undefined" ? window.location.origin : "";
const base =
  !origin || (isLocalHost(origin) && pageOrigin && !isLocalHost(pageOrigin))
    ? pageOrigin
    : origin;

export const socket = io(base || "http://localhost:3000", {
  // autoConnect: false,
  transports: ["websocket"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});
