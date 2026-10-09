import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearAuthToken, getAuthToken } from '@/services/api'
import { useCustomTheme } from '@/context/CustomThemeContext'
import { profileSocket as socket, syncProfileSocket } from '@/services/profileSocket'
import { mergeProfileUpdate } from '@/services/user.service'

const AuthContext = createContext(null)
const extractUser = (data) => data?.user || data?.data?.user || data?.data || data
const validUser = (value) => value && typeof value === 'object' && !Array.isArray(value)
/** Socket session events send `{ sessions: [...] }`; tolerate a bare array too. */
const sessionsFromEvent = (data) => (Array.isArray(data) ? data : Array.isArray(data?.sessions) ? data.sessions : null)

/** Build a Set of followed-player IDs from the user object.
 *  The /me endpoint returns them under `players[].id`. */
const followedIdsFrom = (user) => {
  const list = user?.players ?? []
  if (!Array.isArray(list)) return new Set()
  return new Set(list.map((p) => p?.id ?? p?.playerId ?? p?._id).filter(Boolean))
}

/** Build a Set of followed-team IDs from the user object.
 *  The /me endpoint returns them under `teams[].id`. */
const followedTeamIdsFrom = (user) => {
  const list = user?.teams ?? []
  if (!Array.isArray(list)) return new Set()
  return new Set(list.map((t) => t?.id ?? t?.teamId ?? t?._id).filter(Boolean))
}

/** Extract theme from user and apply via CSS variables */
function applyThemeFromUser(user, loadFromUser) {
  try { loadFromUser(user) } catch { /* non-critical */ }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // Signed-in devices. `null` = not known yet; kept live by the session socket events.
  const [sessions, setSessions] = useState(null)
  const { loadFromUser, clearTheme } = useCustomTheme()

  const refresh = useCallback(async () => {
    try {
      const next = extractUser(await api.me())
      if (validUser(next)) {
        setUser(next)
        applyThemeFromUser(next, loadFromUser)
        return next
      }
      setUser(null)
      clearTheme()
      return null
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearAuthToken()
        setUser(null)
        clearTheme()
        return null
      }
      throw error
    }
  }, [loadFromUser, clearTheme])

  useEffect(() => { refresh().catch(() => {}).finally(() => setLoading(false)) }, [refresh])

  // Realtime profile updates: the backend emits `change_profile` with the changed
  // fields, e.g. { avatar: 'avatars/<id>.webp?v=21' }. Merge them into the user so
  // every avatar (TopBar, Profile) re-renders instantly; the changing `?v=` also
  // busts the browser image cache.
  useEffect(() => {
    const onChangeProfile = (data) => {
      if (!validUser(data)) return
      setUser((prev) => (prev ? mergeProfileUpdate(prev, data) : prev))
    }
    socket.on('change_profile', onChangeProfile)
    return () => socket.off('change_profile', onChangeProfile)
  }, [])

  // Realtime profile edits made from /user/me: `update_me` -> { name, email }.
  useEffect(() => {
    const onUpdateMe = (data) => {
      if (!validUser(data)) return
      const changes = {}
      if (data.name !== undefined) changes.name = data.name
      if (data.email !== undefined) changes.email = data.email
      if (Object.keys(changes).length === 0) return
      setUser((prev) => (prev ? { ...prev, ...changes } : prev))
    }
    socket.on('update_me', onUpdateMe)
    return () => socket.off('update_me', onUpdateMe)
  }, [])

  // Realtime device list. All three events carry the full, current list: `{ sessions: [...] }`.
  //   delete_session   -> a device was signed out (from the Devices screen)
  //   sessions_onlogin -> someone signed in on a new device
  //   logout_sessions  -> a device logged out
  useEffect(() => {
    const onSessions = (data) => {
      const next = sessionsFromEvent(data)
      if (next) setSessions(next)
    }
    const events = ['delete_session', 'sessions_onlogin', 'logout_sessions']
    events.forEach((name) => socket.on(name, onSessions))
    return () => events.forEach((name) => socket.off(name, onSessions))
  }, [])

  // The `/profile` socket exists only for signed-in users: connect (with the
  // current JWT) on login, disconnect on logout. `/matches` is not involved.
  const userId = user?.id ?? user?._id ?? null
  useEffect(() => { syncProfileSocket(!!userId); setSessions(null) }, [userId])

  const login = async (values) => {
    const data = await api.login(values)
    try { await refresh() } catch (error) { if (!getAuthToken()) throw error }
    return data
  }
  const register = (values) => api.register(values)
  const logout = async () => {
    try { await api.logout() } finally { clearAuthToken(); setUser(null); clearTheme() }
  }
  const loggedIn = (!!user || !!getAuthToken()) && user?.status !== 'deleted'
  const followedPlayerIds = useMemo(() => followedIdsFrom(user), [user])
  const isPlayerFollowed = useCallback((playerId) => followedPlayerIds.has(Number(playerId) ?? playerId), [followedPlayerIds])
  const followedTeamIds = useMemo(() => followedTeamIdsFrom(user), [user])
  const isTeamFollowed = useCallback((teamId) => followedTeamIds.has(Number(teamId) ?? teamId), [followedTeamIds])
  return <AuthContext.Provider value={{ user, loading, loggedIn, login, register, logout, refresh, setUser, sessions, setSessions, followedPlayerIds, isPlayerFollowed, followedTeamIds, isTeamFollowed }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
