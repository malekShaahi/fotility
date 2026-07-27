// API client. Cookies are always sent; a token returned by login is also used
// when the backend is configured for bearer auth instead of cookie sessions.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://192.168.1.19:3000/api/v1";
const TOKEN_KEY = "fotility_auth_token";
const SESSION_KEY = "fotility_has_session";
export const hasAuthSession = () => Boolean(localStorage.getItem(SESSION_KEY) || getToken());
export const setAuthSession = (active) => active ? localStorage.setItem(SESSION_KEY, "1") : localStorage.removeItem(SESSION_KEY);
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token
    ? localStorage.setItem(TOKEN_KEY, token)
    : localStorage.removeItem(TOKEN_KEY);

async function request(path, { params, body, headers, ...options } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "")
      url.searchParams.set(key, value);
  });
  const token = getToken();
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...options,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    const message =
      data?.message || data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  getLeagues: () => request("/leagues"),
  searchLeagues: (q) => request("/leagues/search", { params: { q } }),
  getLeagueDetail: (id) => request(`/leagues/${id}`),
  getMatchesToday: () => request("/matches/today"),
  getMatchesByDate: (date, signal) =>
    request("/matches", { params: { date }, signal }),
  getLiveMatches: () => request("/matches/live"),
  getMatchDetail: (id) => request(`/matches/${id}`),
  register: (payload) =>
    request("/register", { method: "POST", body: payload }),
  login: (payload) => request("/login", { method: "POST", body: payload }),
  logout: () => request("/logout"),
  me: () => request("/me"),
  updateMe: (payload) => request("/me", { method: "PATCH", body: payload }),
  deleteMe: () => request("/me", { method: "DELETE" }),
  changePassword: (payload) =>
    request("/change-password", { method: "POST", body: payload }),
  forgotPassword: (payload) =>
    request("/forgot-password", { method: "POST", body: payload }),
  resetPassword: (token, payload) =>
    request(`/reset-password/${encodeURIComponent(token)}`, {
      method: "PATCH",
      body: payload,
    }),
  getSessions: () => request("/users/sessions"),
  removeSession: (id) => request(`/users/session/${id}`, { method: "PATCH" }),
  getUsers: () => request("/users"),
  getUser: (id) => request(`/users/${id}`),
  // The backend toggles the ban state through this endpoint for both actions.
  setUserBan: (id) => request(`/users/${id}/ban`, { method: "PATCH" }),
  banUser: (id) => request(`/users/${id}/ban`, { method: "PATCH" }),
  updateUser: (id, payload) =>
    request(`/users/${id}`, { method: "PATCH", body: payload }),
  syncLeagues: () => request("/sync/leagues"),
  syncLeagueDetails: () => request("/sync/league/detail"),
  syncLeagueDetail: (id) =>
    request(`/sync/league/detail/${encodeURIComponent(id)}`),
  syncMatchDetails: () => request("/sync/matches/detail"),
};
export default api;
