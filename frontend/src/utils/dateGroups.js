import { translate } from '@/i18n'

/**
 * Converts a Date (or anything `new Date()` accepts) into a YYYY-MM-DD key
 * using LOCAL calendar fields. This is the one function every "which day
 * does this belong to" decision in the app should go through.
 *
 * Deliberately does NOT go through `.toISOString()`, which reports the date
 * in UTC — for any timezone ahead of UTC (e.g. Europe), converting a local
 * midnight back to UTC rolls it onto the *previous* UTC day, which silently
 * shifted every date bucket/query in this app by a day.
 */
export function toLocalISODate(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfDay(date) {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function dayKey(iso) {
  return toLocalISODate(iso)
}

export function dayLabel(iso, language = 'en') {
  const target = startOfDay(iso)
  const today = startOfDay(new Date())
  const diff = Math.round((target - today) / 86400000)
  if (diff === 0) return translate(language, 'common.today')
  if (diff === 1) return translate(language, 'common.tomorrow')
  if (diff === 2) return translate(language, 'common.dayAfterTomorrow')
  if (diff === -1) return translate(language, 'common.yesterday')
  const locale = language === 'fa' ? 'fa-u-ca-gregory-nu-latn' : 'en-US'
  return target.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
}

/** Groups matches by calendar day (using kickoff time), sorted earliest first. */
export function groupMatchesByDay(matches, language = 'en') {
  const list = Array.isArray(matches) ? matches : []
  const map = new Map()
  list.forEach((m) => {
    if (!m?.kickoff) return
    const key = dayKey(m.kickoff)
    if (!key) return
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(m)
  })
  return [...map.entries()]
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([key, list]) => ({ key, label: dayLabel(list[0]?.kickoff, language), matches: list }))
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

/**
 * Canonical match display order used across the whole app:
 *   1. Live matches
 *   2. Today's matches (whether already played earlier today or still to
 *      come)
 *   3. Future upcoming fixtures
 *   4. Everything else (older, finished matches)
 * Ties within a tier are broken by kickoff time, soonest first.
 */
export function sortMatchesByPriority(matches) {
  const list = Array.isArray(matches) ? matches : []
  const today = toLocalISODate(new Date())
  const now = Date.now()

  function tier(m) {
    if (m?.status === 'LIVE') return 0
    if (m?.kickoff && dayKey(m.kickoff) === today) return 1
    if (m?.kickoff && new Date(m.kickoff).getTime() > now) return 2
    return 3
  }

  return [...list].sort((a, b) => {
    const ta = tier(a)
    const tb = tier(b)
    if (ta !== tb) return ta - tb
    return new Date(a?.kickoff || 0) - new Date(b?.kickoff || 0)
  })
}
