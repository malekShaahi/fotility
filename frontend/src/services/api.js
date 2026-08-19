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
  getLeagueDetail: (id, opts) => { const p = {}; if (opts?.page != null) p.page = opts.page; if (opts?.limit != null) p.limit = opts.limit; return request(`/leagues/${id}`, { params: Object.keys(p).length ? p : undefined }) }, getMatchesToday: () => request('/matches/today'),
  getMatchesByDate: (date, signal) => request('/matches', { params: { date }, signal }), getLiveMatches: () => request('/matches/live'), getMatchDetail: (id) => request(`/matches/${id}`), getMatchH2H: (id, { page, limit } = {}) => request(`/matches/${id}/h2h`, { params: { page: page || 1, limit: limit || 10 } }),
  searchPlayers: (name, signal) => request('/search', { params: { name }, signal }),
  // Unified search — /search returns { status, players[], teams[], match[], league[] }
  // Teams come with { id, name, teamLogo } ready to use.
  searchAll: async (q, limit = 10, signal) => {
    if (!q || !q.trim()) return { players: [], matches: [], leagues: [], teams: [] }
    const res = await request('/search', { params: { name: q, limit }, signal }).catch(() => null)
    if (!res) return { players: [], matches: [], leagues: [], teams: [] }

    const players = (res.players || []).filter(Boolean).slice(0, limit).map((p) => ({ ...p, type: 'player' }))
    const teams = (res.teams || []).filter(Boolean).slice(0, limit).map((t) => ({ ...t, type: 'team' }))
    const matches = (res.match || []).filter(Boolean).slice(0, limit).map((m) => ({ ...m, type: 'match' }))
    const leagues = (res.league || []).filter(Boolean).slice(0, limit)

    return { players, matches, leagues, teams }
  },
  getPlayer: (id, signal) => request(`/player/${encodeURIComponent(id)}`, { signal }),
  getPlayerProfile: (id, signal) => request(`/player/profile/${encodeURIComponent(id)}`, { signal }),
  followPlayer: (id) => protectedRequest(`/player/${encodeURIComponent(id)}/follow`, { method: 'POST' }),
  unfollowPlayer: (id) => protectedRequest(`/player/${encodeURIComponent(id)}/follow`, { method: 'DELETE' }),
  getTeam: (id, signal) => request(`/team/${encodeURIComponent(id)}`, { signal }),
  followTeam: (id) => protectedRequest(`/team/${encodeURIComponent(id)}/follow`, { method: 'POST' }),
  unfollowTeam: (id) => protectedRequest(`/team/${encodeURIComponent(id)}/follow`, { method: 'DELETE' }),
  register: (payload) => request('/register', { method: 'POST', body: payload }),
  login: async (payload) => { clearAuthToken(); const data = await request('/login', { method: 'POST', body: payload }); setAuthToken(extractToken(data)); return data },
  logout: () => protectedRequest('/logout'), me: () => protectedRequest('/me'),
  verifyEmail: async (token) => { const data = await request(`/verify-email/${encodeURIComponent(token)}`); setAuthToken(extractToken(data)); return data },
  resendEmail: (email) => request('/resend-email', { method: 'POST', body: { email } }),
  updateMe: (payload) => protectedRequest('/me', { method: 'PATCH', body: payload }), deleteMe: () => protectedRequest('/me', { method: 'DELETE' }),
  changePassword: (payload) => protectedRequest('/change-password', { method: 'POST', body: payload }), forgotPassword: (payload) => request('/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (token, payload) => request(`/reset-password/${encodeURIComponent(token)}`, { method: 'PATCH', body: payload }),
  getSessions: () => protectedRequest('/users/sessions'), removeSession: (id) => protectedRequest(`/users/session/${id}`, { method: 'PATCH' }),
  // Gamification / daily challenges. `options` may carry an AbortSignal.
  getChallenges: (options) => protectedRequest('/challenges', options),
  getMyChallenges: (options) => protectedRequest('/me/challenges', options),
  reportActivity: (payload) => protectedRequest('/activity', { method: 'POST', body: payload }),
  // Browse users with pagination (kept for the "Load users" button).
  getUsers: ({ page, limit } = {}) => protectedRequest('/users', { params: { page: page || 1, limit: limit || 10 } }),
  // Admin search: POST /users with { name, id } — only one field is required.
  // The backend returns users matching the supplied name and/or id.
  searchUsers: (payload = {}) => protectedRequest('/users', { method: 'POST', body: payload }),
  getUser: (id) => protectedRequest(`/users/${id}`), setUserBan: (id) => protectedRequest(`/users/${id}/ban`, { method: 'PATCH' }), banUser: (id) => protectedRequest(`/users/${id}/ban`, { method: 'PATCH' }),
  updateUser: (id, payload) => protectedRequest(`/users/${id}`, { method: 'PATCH', body: payload }), syncLeagues: () => protectedRequest('/sync/leagues'), syncLeagueDetails: () => protectedRequest('/sync/league/detail'), syncLeagueDetail: (id) => protectedRequest(`/sync/league/detail/${encodeURIComponent(id)}`), syncMatchDetails: () => protectedRequest('/sync/matches/detail'),
  // ── User match predictions ──
  submitPrediction: (matchId, { homeScore, awayScore }) => protectedRequest(`/matche/prediction`, { method: 'POST', body: { homeScore, awayScore, matchId: String(matchId) } }),
  getPrediction: (matchId) => protectedRequest(`/matche/${matchId}/prediction`),
  // ── Theme management ──
  getThemes: () => protectedRequest('/themes'),
  createTheme: (payload) => protectedRequest('/theme/create', { method: 'POST', body: payload }),
  deleteTheme: (name) => protectedRequest(`/themes/${encodeURIComponent(name)}/delete`, { method: 'DELETE' }),
  activateTheme: (name) => protectedRequest(`/user/theme/${encodeURIComponent(name)}/active`, { method: 'PATCH' }),
  removeActiveTheme: () => protectedRequest('/user/theme/remove', { method: 'DELETE' }),
}
export default api
