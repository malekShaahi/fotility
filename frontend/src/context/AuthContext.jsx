import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearAuthToken, getAuthToken } from '@/services/api'
import { useCustomTheme } from '@/context/CustomThemeContext'
import { socket } from '@/services/socket'
import { mergeProfileUpdate } from '@/services/user.service'

const AuthContext = createContext(null)
const extractUser = (data) => data?.user || data?.data?.user || data?.data || data
const validUser = (value) => value && typeof value === 'object' && !Array.isArray(value)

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

  // Let the socket authenticate as the current user after login / logout.
  const userId = user?.id ?? user?._id ?? null
  useEffect(() => { socket.reauth() }, [userId])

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
  return <AuthContext.Provider value={{ user, loading, loggedIn, login, register, logout, refresh, setUser, followedPlayerIds, isPlayerFollowed, followedTeamIds, isTeamFollowed }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
