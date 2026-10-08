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

/** Server origin shared by the default socket and the `/admin` namespace. */
export const SOCKET_URL = base || pageOrigin || "http://localhost:3000";

let realSocket = null;
let loadPromise = null;

const pendingOps = [];

function replay() {
  for (const [op, event, payload] of pendingOps.splice(0)) {
    if (op === "on") {
      realSocket.on(event, payload);
    } else if (op === "emit") {
      realSocket.emit(event, ...payload);
    }
  }
}

export function initSocket() {
  if (realSocket) {
    realSocket.connect();
    return Promise.resolve(realSocket);
  }

  if (!loadPromise) {
    loadPromise = import("socket.io-client").then(({ io }) => {
      realSocket = io(SOCKET_URL, {
        // Function form: evaluated on every (re)connect, so a token obtained
        // after login is used instead of the stale one from page load.
        auth: (cb) => {
          let jwt = null;
          try {
            jwt = localStorage.getItem("fotility.authToken");
          } catch {
            /* storage unavailable */
          }
          cb({ jwt });
        },

        transports: ["websocket"],

        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
      });

      realSocket.on("connect", () => {
        console.log("Socket connected:", realSocket.id);
      });

      realSocket.on("disconnect", (reason) => {
        console.log("Socket disconnected:", reason);
      });

      realSocket.on("connect_error", (error) => {
        console.error("Socket connection error:", error.message);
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
    if (realSocket) {
      realSocket.on(event, listener);
    } else {
      pendingOps.push(["on", event, listener]);
    }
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

    if (index !== -1) {
      pendingOps.splice(index, 1);
    }
  },

  emit(event, ...args) {
    if (realSocket) {
      realSocket.emit(event, ...args);
    } else {
      pendingOps.push(["emit", event, args]);
    }
  },

  connect() {
    return initSocket();
  },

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
