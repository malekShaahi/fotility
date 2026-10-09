// `/profile` namespace: change_profile, update_me, delete_session,
// sessions_onlogin, logout_sessions.
//
// Signed-in users only. It authenticates with the JWT and is opened on login
// and closed on logout; guests never connect to it. It shares nothing with
// the public `/matches` socket.

import { getAuthToken } from "./api";
import { createNamespaceSocket } from "./socketBase";

export const PROFILE_NAMESPACE = "/profile";

export const profileSocket = createNamespaceSocket(PROFILE_NAMESPACE, {
  // Evaluated on every (re)connect, so the token obtained after login is used.
  getAuth: () => ({ jwt: getAuthToken() || null }),
});

/**
 * Keeps the `/profile` socket in sync with the auth state.
 *   signed in  -> (re)connect so the server re-reads the current JWT
 *   signed out -> disconnect, nothing is listening for a guest
 */
export function syncProfileSocket(isSignedIn) {
  if (isSignedIn) return profileSocket.reconnect();
  profileSocket.disconnect();
  return Promise.resolve();
}
