// Websocket connection for the `/admin` namespace (admins only).
//
//   io(`${url}/admin`, { auth: { jwt } })
//
// It is separate from the public socket in ./socket.js and is only opened while
// the admin panel is mounted, so regular users never connect to it.
// socket.io-client is imported dynamically, like in ./socket.js.

import { SOCKET_URL } from "./socketBase";
import { getAuthToken } from "./api";

export const ADMIN_NAMESPACE = "/admin";
export const ADMIN_EVENTS = {
  // payload: { name, banStatus, role, email }  (banStatus here is the status string)
  userUpdated: "update_user_by_admin",
  // payload: { banStatus: boolean, userStatus: "active" | "banned" | "deleted" }
  banStatus: "ban_status",
};

let adminSocket = null;
let loadPromise = null;

/** Opens (or re-opens) the admin socket and resolves with the instance. */
export function connectAdminSocket() {
  if (adminSocket) {
    if (!adminSocket.connected) adminSocket.connect();
    return Promise.resolve(adminSocket);
  }

  if (!loadPromise) {
    loadPromise = import("socket.io-client").then(({ io }) => {
      adminSocket = io(`${SOCKET_URL}${ADMIN_NAMESPACE}`, {
        // Function form: evaluated on every (re)connect so a fresh token is used.
        auth: (cb) => cb({ jwt: getAuthToken() }),
        transports: ["websocket"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
      });

      adminSocket.on("connect", () => {
        console.log("Admin socket connected:", adminSocket.id);
      });
      adminSocket.on("disconnect", (reason) => {
        console.log("Admin socket disconnected:", reason);
      });
      adminSocket.on("connect_error", (error) => {
        console.error("Admin socket connection error:", error.message);
      });

      return adminSocket;
    });
  }

  return loadPromise;
}

/** Closes the admin socket (listeners are kept; call connect again to reuse). */
export function disconnectAdminSocket() {
  adminSocket?.disconnect();
}
