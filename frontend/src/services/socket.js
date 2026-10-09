// One lazy socket.io connection per backend namespace:
//   /matches  -> live matches, match rooms (join-match, match-update, ...)
//   /profile  -> avatar / account / device-session events
//   /admin    -> see ./adminSocket.js
//
// socket.io-client is dynamically imported after the app has painted.
// Calls made before the real socket is ready are queued and replayed.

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

export const MATCHES_NAMESPACE = "/matches";
export const PROFILE_NAMESPACE = "/profile";

function readJwt() {
  try {
    return localStorage.getItem("fotility.authToken");
  } catch {
    return null; /* storage unavailable */
  }
}

/**
 * Creates a lazily-connected socket for one namespace. The returned wrapper
 * has the same API the app used before (on / off / emit / connect / ...), and
 * queues calls made before socket.io-client has finished loading.
 */
function createNamespaceSocket(namespace) {
  let realSocket = null;
  let loadPromise = null;
  const pendingOps = [];

  const replay = () => {
    for (const [op, event, payload] of pendingOps.splice(0)) {
      if (op === "on") realSocket.on(event, payload);
      else if (op === "emit") realSocket.emit(event, ...payload);
    }
  };

  const init = () => {
    if (realSocket) {
      realSocket.connect();
      return Promise.resolve(realSocket);
    }

    if (!loadPromise) {
      loadPromise = import("socket.io-client").then(({ io }) => {
        realSocket = io(`${SOCKET_URL}${namespace}`, {
          // Function form: evaluated on every (re)connect, so a token obtained
          // after login is used instead of the stale one from page load.
          auth: (cb) => cb({ jwt: readJwt() }),
          transports: ["websocket"],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
        });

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

  const wrapper = {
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

    connect: init,

    disconnect() {
      realSocket?.disconnect();
    },

    /** Reconnect so the server re-reads the JWT (call after login / logout). */
    reauth() {
      if (!realSocket) return;
      realSocket.disconnect();
      realSocket.connect();
    },
  };

  return { wrapper, init };
}

const matches = createNamespaceSocket(MATCHES_NAMESPACE);
const profile = createNamespaceSocket(PROFILE_NAMESPACE);

/** `/matches` namespace: live matches + per-match rooms. */
export const matchesSocket = matches.wrapper;
/** `/profile` namespace: change_profile, update_me, session events. */
export const profileSocket = profile.wrapper;

/** Opens every public namespace socket (admin is opened by the admin panel). */
export function initSocket() {
  return Promise.all([matches.init(), profile.init()]);
}

/** Re-authenticate every namespace socket (after login / logout). */
export function reauthSockets() {
  matchesSocket.reauth();
  profileSocket.reauth();
}

initSocket();
