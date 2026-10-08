import { useEffect, useRef } from "react";
import {
  ADMIN_EVENTS,
  connectAdminSocket,
  disconnectAdminSocket,
} from "../services/adminSocket";

/**
 * Connects to the `/admin` socket namespace while the calling component is
 * mounted and listens for the admin events.
 *
 * Handlers:
 *  - onUserUpdated(data) -> `update_user_by_admin`
 *      { name, banStatus (status string), role, email }
 *  - onBanStatus(data)   -> `ban_status`
 *      { banStatus: boolean, userStatus: "active" | "banned" | "deleted" }
 *
 * @param {{ onUserUpdated?: Function, onBanStatus?: Function }} handlers
 * @param {boolean} [enabled=true] set to false to skip connecting
 */
export default function useAdminSocket(handlers, enabled = true) {
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    let active = null;
    const onUserUpdated = (data) => handlersRef.current?.onUserUpdated?.(data);
    const onBanStatus = (data) => handlersRef.current?.onBanStatus?.(data);

    connectAdminSocket().then((s) => {
      if (cancelled) return;
      active = s;
      s.on(ADMIN_EVENTS.userUpdated, onUserUpdated);
      s.on(ADMIN_EVENTS.banStatus, onBanStatus);
    });

    return () => {
      cancelled = true;
      active?.off(ADMIN_EVENTS.userUpdated, onUserUpdated);
      active?.off(ADMIN_EVENTS.banStatus, onBanStatus);
      disconnectAdminSocket();
    };
  }, [enabled]);
}
