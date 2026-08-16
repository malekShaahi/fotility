// socket.io-client is one of the heaviest dependencies in the bundle, so it
// is imported dynamically AFTER the app has painted. Until the real socket
// exists, `socket` is a tiny shim that records on/off/emit/connect calls and
// replays them once the connection is ready — consumers never notice.

// Resolve the backend origin from the environment instead of hardcoding it.
// Falls back to the page origin (reverse-proxy / preview) when the API base is
// a local address but the page itself is served from a public host.
const apiBase = import.meta.env.VITE_API_BASE_URL || "";
const isLocalHost = (u) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(u);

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

let realSocket = null;
let loadPromise = null;
// Queue of [op, event, payloadOrListener] made before the real socket loads.
const pendingOps = [];

function replay() {
  for (const [op, event, payload] of pendingOps.splice(0)) {
    if (op === "on") realSocket.on(event, payload);
    else if (op === "emit") realSocket.emit(event, ...payload);
  }
}

/**
 * Load socket.io-client, create the connection and replay any queued calls.
 * Safe to call repeatedly — subsequent calls just reconnect the same socket.
 */
export function initSocket() {
  if (realSocket) {
    realSocket.connect();
    return Promise.resolve(realSocket);
  }
  if (!loadPromise) {
    loadPromise = import("socket.io-client").then(({ io }) => {
      realSocket = io(base || `${pageOrigin || "http://localhost:3000"}`, {
        transports: ["websocket"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
      });
      replay();
      return realSocket;
    });
  }
  return loadPromise;
}

export const socket = {
  get connected() {
    return Boolean(realSocket?.connected);
  },
  on(event, listener) {
    if (realSocket) realSocket.on(event, listener);
    else pendingOps.push(["on", event, listener]);
  },
  off(event, listener) {
    if (realSocket) {
      realSocket.off(event, listener);
      return;
    }
    const i = pendingOps.findIndex(
      ([op, e, l]) => op === "on" && e === event && l === listener,
    );
    if (i !== -1) pendingOps.splice(i, 1);
  },
  emit(event, ...args) {
    if (realSocket) realSocket.emit(event, ...args);
    else pendingOps.push(["emit", event, args]);
  },
  connect() {
    return initSocket();
  },
  disconnect() {
    realSocket?.disconnect();
  },
};
