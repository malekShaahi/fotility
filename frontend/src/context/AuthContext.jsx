import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearAuthToken, getAuthToken } from '@/services/api'
const AuthContext = createContext(null)
const extractUser = (data) => data?.user || data?.data?.user || data?.data || data
const validUser = (value) => value && typeof value === 'object' && !Array.isArray(value)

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
  return <AuthContext.Provider value={{ user, loading, loggedIn, login, register, logout, refresh, setUser }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
