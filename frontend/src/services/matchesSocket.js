// `/matches` namespace: live matches + per-match rooms
// (join-match, leave-match, join-home-live, match-update, live-match-update).
//
// Public: guests and signed-in users connect exactly the same way. No JWT is
// ever sent, and login / logout never touches this socket.

import { createNamespaceSocket } from "./socketBase";

export const MATCHES_NAMESPACE = "/matches";

export const matchesSocket = createNamespaceSocket(MATCHES_NAMESPACE);

/** Opens the `/matches` socket (idempotent). */
export function initMatchesSocket() {
  return matchesSocket.connect();
}
