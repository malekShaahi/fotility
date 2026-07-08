function startOfDay(date) {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function dayKey(iso) {
  return startOfDay(iso).toISOString().slice(0, 10)
}

function dayLabel(iso) {
  const target = startOfDay(iso)
  const today = startOfDay(new Date())
  const diff = Math.round((target - today) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return target.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

/** Groups matches by calendar day (using kickoff time), sorted earliest first. */
export function groupMatchesByDay(matches) {
  const list = Array.isArray(matches) ? matches : []
  const map = new Map()
  list.forEach((m) => {
    if (!m?.kickoff) return
    const key = dayKey(m.kickoff)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(m)
  })
  return [...map.entries()]
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([key, list]) => ({ key, label: dayLabel(list[0]?.kickoff), matches: list }))
}

/** Upcoming (or in-progress) fixtures for a league within the next `days` days. */
export function getUpcomingFixturesForLeague(matches, leagueId, days = 7) {
  const list = Array.isArray(matches) ? matches : []
  const now = Date.now()
  const horizon = now + days * 86400000
  const grace = 3 * 60 * 60 * 1000 // keep matches that just kicked off

  return list
    .filter((m) => m?.leagueId === leagueId)
    .filter((m) => {
      const t = new Date(m?.kickoff).getTime()
      if (Number.isNaN(t)) return false
      return t >= now - grace && t <= horizon
    })
    .sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff))
}
