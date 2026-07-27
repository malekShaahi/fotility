import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, setToken, getToken, hasAuthSession, setAuthSession } from '@/services/api'
const AuthContext = createContext(null)
const extractUser = (data) => data?.user || data?.data?.user || data?.data || data
const extractToken = (data) => data?.token || data?.accessToken || data?.data?.token || data?.data?.accessToken
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => { try { const data = await api.me(); const next = extractUser(data); if (next && typeof next === 'object') setUser(next); return next } catch (e) { if (e.status === 401 || e.status === 403) { setToken(null); setAuthSession(false); setUser(null) } throw e } }, [])
  useEffect(() => {
    if (!hasAuthSession()) { setLoading(false); return }
    refresh().catch(() => {}).finally(() => setLoading(false))
  }, [refresh])
  const login = async (values) => { const data = await api.login(values); setToken(extractToken(data)); setAuthSession(true); const next = extractUser(data); if (next && typeof next === 'object' && !Array.isArray(next)) setUser(next); else await refresh().catch(() => {}); return data }
  const register = (values) => api.register(values)
  const logout = async () => { try { await api.logout() } finally { setToken(null); setAuthSession(false); setUser(null) } }
  return <AuthContext.Provider value={{ user, loading, loggedIn: !!user || hasAuthSession(), login, register, logout, refresh, setUser }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
