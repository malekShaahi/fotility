import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearAuthToken, getAuthToken } from '@/services/api'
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    try {
      const next = extractUser(await api.me())
      if (validUser(next)) { setUser(next); return next }
      setUser(null); return null
    } catch (error) {
      if (error.status === 401 || error.status === 403) { clearAuthToken(); setUser(null); return null }
      throw error
    }
  }, [])
  useEffect(() => { refresh().catch(() => {}).finally(() => setLoading(false)) }, [refresh])
  const login = async (values) => {
    const data = await api.login(values)
    // A token is already a successful authentication result. Do not relabel a later
    // /me transport failure as bad credentials; refresh will populate the user when available.
    try { await refresh() } catch (error) { if (!getAuthToken()) throw error }
    return data
  }
  const register = (values) => api.register(values)
  const logout = async () => { try { await api.logout() } finally { clearAuthToken(); setUser(null) } }
  const loggedIn = (!!user || !!getAuthToken()) && user?.status !== 'deleted'
  const followedPlayerIds = useMemo(() => followedIdsFrom(user), [user])
  const isPlayerFollowed = useCallback((playerId) => followedPlayerIds.has(Number(playerId) ?? playerId), [followedPlayerIds])
  const followedTeamIds = useMemo(() => followedTeamIdsFrom(user), [user])
  const isTeamFollowed = useCallback((teamId) => followedTeamIds.has(Number(teamId) ?? teamId), [followedTeamIds])
  return <AuthContext.Provider value={{ user, loading, loggedIn, login, register, logout, refresh, setUser, followedPlayerIds, isPlayerFollowed, followedTeamIds, isTeamFollowed }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
