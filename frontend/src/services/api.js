// Thin fetch-based client for your backend. No extra dependency required.
// Configure the base URL via the VITE_API_BASE_URL env var — see .env.example
// and API_SETUP.md at the project root for details.

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000/api/v1";
async function request(path, { params, ...options } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null)
        url.searchParams.set(key, value);
    });
  }

  const res = await fetch(url.toString(), {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    throw new Error(
      `API request failed (${res.status} ${res.statusText}): ${path}`,
    );
  }

  return res.json();
}

export const api = {
  // GET /leagues
  getLeagues: () => request("/leagues"),
  // GET /leagues/search?q=...
  searchLeagues: (q) => request("/leagues/search", { params: { q } }),
  // GET /leagues/:id  → table + fixtures (+ playoffs) for a league
  getLeagueDetail: (leagueId) => request(`/leagues/${leagueId}`),
  // GET /matches/today
  getMatchesToday: () => request("/matches/today"),
  // GET /matches?date=YYYY-MM-DD
  getMatchesByDate: (date, signal) =>
    request("/matches", { params: { date }, signal }),
  // GET /matches/live
  getLiveMatches: () => request("/matches/live"),
  // GET /matches/:id
  getMatchDetail: (matchId) => request(`/matches/${matchId}`),
};

export default api;
