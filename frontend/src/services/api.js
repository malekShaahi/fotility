// The API supports both its HTTP-only cookie session and bearer-token sessions.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const TOKEN_KEY = 'fotility.authToken'

export const getAuthToken = () => {
  try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}
export const setAuthToken = (token) => {
  try {
    if (typeof token === 'string' && token.trim()) localStorage.setItem(TOKEN_KEY, token.trim())
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* Storage may be unavailable (for example, private browsing). */ }
}
export const clearAuthToken = () => setAuthToken('')

export const extractToken = (data) => {
  if (!data || typeof data !== 'object') return ''
  return [data.token, data.loginToken, data.accessToken, data.access_token, data.data?.token, data.data?.loginToken, data.data?.accessToken]
    .find((value) => typeof value === 'string' && value.trim()) || ''
}

const messagesFrom = (value, seen = new Set()) => {
  if (value === null || value === undefined) return []
  if (typeof value === 'string' || typeof value === 'number') return [String(value)]
  if (typeof value !== 'object' || seen.has(value)) return []
  seen.add(value)
  if (Array.isArray(value)) return value.flatMap((item) => messagesFrom(item, seen))
  return Object.values(value).flatMap((item) => messagesFrom(item, seen))
}

export const errorMessage = (data, fallback = 'Something went wrong.') => {
  if (typeof data === 'string' && data.trim()) return data
  if (!data || typeof data !== 'object') return fallback
  // APIs commonly put the useful text under one or more of these nested keys.
  const direct = [data.message, data.messgae, data.error?.message, data.error?.error, data.data?.message, data.data?.error?.message]
    .find((value) => typeof value === 'string' && value.trim())
  if (direct) return direct
  const details = messagesFrom(data.errors || data.error?.errors || data.data?.errors || data.error || data.data)
    .filter((item) => item && !/^(?:fail|failed|error|success)$/i.test(item))
  return [...new Set(details)].join(', ') || fallback
}
export const responseMessage = (data, fallback = 'Done.') => errorMessage(data, fallback)

async function request(path, { params, body, headers, auth = false, ...options } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin)
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
  })
  const token = auth ? getAuthToken() : ''
  const response = await fetch(url, {
    credentials: 'include',
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...options,
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  const failedBody = data && typeof data === 'object' && ['fail', 'failed', 'error'].includes(String(data.status || '').toLowerCase())
  if (!response.ok || failedBody) {
    const error = new Error(errorMessage(data, `Request failed (${response.status})`))
    error.status = response.status
    error.data = data
    // Only an authenticated request can prove that the stored session is no longer valid.
    if (auth && (response.status === 401 || response.status === 403)) clearAuthToken()
    throw error
  }
  return data
}

const protectedRequest = (path, options = {}) => request(path, { ...options, auth: true })
export const api = {
  getLeagues: () => request('/leagues'), searchLeagues: (q) => request('/leagues/search', { params: { q } }),
  getLeagueDetail: (id) => request(`/leagues/${id}`), getMatchesToday: () => request('/matches/today'),
  getMatchesByDate: (date, signal) => request('/matches', { params: { date }, signal }), getLiveMatches: () => request('/matches/live'), getMatchDetail: (id) => request(`/matches/${id}`),
  searchPlayers: (name, signal) => request('/search', { params: { name }, signal }),
  // Unified search that returns normalized players/matches/leagues buckets.
  // /search returns players (and the backend may also include matches & leagues),
  // /leagues/search returns league standings. We merge both so the UI can filter
  // by type without needing any new backend endpoint.
  searchAll: async (q, limit = 10, signal) => {
    if (!q || !q.trim()) return { players: [], matches: [], leagues: [] }
    const [playerRes, leagueRes] = await Promise.allSettled([
      request('/search', { params: { name: q, limit }, signal }),
      request('/leagues/search', { params: { q, limit }, signal }),
    ])
    const playerData = playerRes.status === 'fulfilled' ? playerRes.value : null
    const leagueData = leagueRes.status === 'fulfilled' ? leagueRes.value : null

    // Player data may already be split into buckets, or be a flat list.
    const playerRoot = playerData?.data || playerData?.result || playerData?.resualt || playerData || {}
    const playersRaw = Array.isArray(playerRoot) ? playerRoot
      : (playerRoot.players || playerRoot.playerData || playerRoot.player || playerRoot.results || playerRoot.data || [])
    const matchesRaw = Array.isArray(playerRoot) ? [] : (playerRoot.matches || playerRoot.matchData || playerRoot.match || [])
    const leaguesFromPlayer = Array.isArray(playerRoot) ? [] : (playerRoot.leagues || playerRoot.league || [])

    // Leagues from /leagues/search -> leagueData[] at top level OR inside resualt.tableData.groups[].standings[]
    const leaguesFromSearch = []
    if (leagueData) {
      const ld = leagueData?.leagueData
      if (Array.isArray(ld)) {
        ld.forEach((league) => {
          leaguesFromSearch.push({
            id: league?.id,
            name: league?.name,
            ccode: league?.ccode,
            type: 'league',
          })
        })
      }
      // Also surface matching teams from standings, since /leagues/search returns a standings table
      // (some "leagues" hits are actually team names — surface them as league entries for the user).
      const tableData = leagueData?.resualt?.tableData || leagueData?.result?.tableData || leagueData?.data?.tableData
      if (tableData?.groups) {
        tableData.groups.forEach((g) => {
          ;(g?.standings || []).forEach((s) => {
            if (!s) return
            leaguesFromSearch.push({
              id: s?.teamId ?? s?.id,
              name: s?.name || s?.shortName,
              shortName: s?.shortName,
              groupName: g?.groupName,
              leagueId: tableData?.leagueId,
              leagueName: tableData?.leagueName || s?.leagueName,
              type: 'team',
            })
          })
        })
      }
    }

    return {
      players: (playersRaw || []).filter(Boolean).slice(0, limit).map((p) => ({ ...p, type: 'player' })),
      matches: (matchesRaw || []).filter(Boolean).slice(0, limit).map((m) => ({ ...m, type: 'match' })),
      leagues: [...leaguesFromPlayer, ...leaguesFromSearch].filter(Boolean).slice(0, limit),
    }
  },
  getPlayer: (id, signal) => request(`/player/${encodeURIComponent(id)}`, { signal }),
  getPlayerProfile: (id, signal) => request(`/player/profile/${encodeURIComponent(id)}`, { signal }),
  followPlayer: (id) => protectedRequest(`/player/${encodeURIComponent(id)}/follow`, { method: 'POST' }),
  unfollowPlayer: (id) => protectedRequest(`/player/${encodeURIComponent(id)}/follow`, { method: 'DELETE' }),
  register: (payload) => request('/register', { method: 'POST', body: payload }),
  login: async (payload) => { clearAuthToken(); const data = await request('/login', { method: 'POST', body: payload }); setAuthToken(extractToken(data)); return data },
  logout: () => protectedRequest('/logout'), me: () => protectedRequest('/me'),
  verifyEmail: async (token) => { const data = await request(`/verify-email/${encodeURIComponent(token)}`); setAuthToken(extractToken(data)); return data },
  resendEmail: (email) => request('/resend-email', { method: 'POST', body: { email } }),
  updateMe: (payload) => protectedRequest('/me', { method: 'PATCH', body: payload }), deleteMe: () => protectedRequest('/me', { method: 'DELETE' }),
  changePassword: (payload) => protectedRequest('/change-password', { method: 'POST', body: payload }), forgotPassword: (payload) => request('/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (token, payload) => request(`/reset-password/${encodeURIComponent(token)}`, { method: 'PATCH', body: payload }),
  getSessions: () => protectedRequest('/users/sessions'), removeSession: (id) => protectedRequest(`/users/session/${id}`, { method: 'PATCH' }),
  getUsers: () => protectedRequest('/users'), getUser: (id) => protectedRequest(`/users/${id}`), setUserBan: (id) => protectedRequest(`/users/${id}/ban`, { method: 'PATCH' }), banUser: (id) => protectedRequest(`/users/${id}/ban`, { method: 'PATCH' }),
  updateUser: (id, payload) => protectedRequest(`/users/${id}`, { method: 'PATCH', body: payload }), syncLeagues: () => protectedRequest('/sync/leagues'), syncLeagueDetails: () => protectedRequest('/sync/league/detail'), syncLeagueDetail: (id) => protectedRequest(`/sync/league/detail/${encodeURIComponent(id)}`), syncMatchDetails: () => protectedRequest('/sync/matches/detail'),
}
export default api
