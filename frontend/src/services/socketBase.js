// Shared plumbing for the namespace sockets. This file knows NOTHING about
// auth or about any specific namespace:
//   ./matchesSocket.js -> `/matches` (public, no JWT, guests allowed)
//   ./profileSocket.js -> `/profile` (JWT, signed-in users only)
//   ./adminSocket.js   -> `/admin`   (JWT, admins only)
//
// socket.io-client is dynamically imported on first connect. Calls made
// before the real socket is ready are queued and replayed.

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

/** Server origin shared by all namespace sockets. */
export const SOCKET_URL = base || pageOrigin || "http://localhost:3000";

/**
 * Creates a lazily-connected socket wrapper for one namespace.
 *
 * @param {string} namespace e.g. "/matches"
 * @param {{ getAuth?: () => object }} [options]
 *   getAuth: optional. Evaluated on every (re)connect and sent as the
 *   handshake `auth` payload. Omit it for a namespace that needs no auth.
 */
export function createNamespaceSocket(namespace, { getAuth } = {}) {
  let realSocket = null;
  let loadPromise = null;
  const pendingOps = [];

  const replay = () => {
    for (const [op, event, payload] of pendingOps.splice(0)) {
      if (op === "on") realSocket.on(event, payload);
      else if (op === "emit") realSocket.emit(event, ...payload);
    }
  };

  const connect = () => {
    if (realSocket) {
      if (!realSocket.connected) realSocket.connect();
      return Promise.resolve(realSocket);
    }

    if (!loadPromise) {
      loadPromise = import("socket.io-client").then(({ io }) => {
        const options = {
          transports: ["websocket"],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
        };
        // Function form: evaluated on every (re)connect, so a fresh value is
        // used instead of a stale one from page load.
        if (getAuth) options.auth = (cb) => cb(getAuth());

        realSocket = io(`${SOCKET_URL}${namespace}`, options);

        realSocket.on("connect", () => {
          console.log(`Socket ${namespace} connected:`, realSocket.id);
        });
        realSocket.on("disconnect", (reason) => {
          console.log(`Socket ${namespace} disconnected:`, reason);
        });
        realSocket.on("connect_error", (error) => {
          console.error(`Socket ${namespace} connection error:`, error.message);
        });

        replay();
        return realSocket;
      });
    }

    return loadPromise;
  };

  return {
    namespace,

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
      const index = pendingOps.findIndex(
        ([op, eventName, callback]) =>
          op === "on" && eventName === event && callback === listener,
      );
      if (index !== -1) pendingOps.splice(index, 1);
    },

    emit(event, ...args) {
      if (realSocket) realSocket.emit(event, ...args);
      else pendingOps.push(["emit", event, args]);
    },

    connect,

    disconnect() {
      realSocket?.disconnect();
    },

    /** Drop the connection and open a new one (re-evaluates `getAuth`). */
    reconnect() {
      if (!realSocket) return connect();
      realSocket.disconnect();
      realSocket.connect();
      return Promise.resolve(realSocket);
    },
  };
}
