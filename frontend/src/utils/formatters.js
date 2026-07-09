export function initials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

export function formatKickoff(iso) {
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** Full date + time for a kickoff, used when a match hasn't started yet
 *  and there's no score to show. */
export function formatKickoffFull(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const datePart = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
  const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return `${datePart} · ${timePart}`
}

export function formatStat(value, format) {
  if (value === null || value === undefined) return '-'
  if (format === 'percentage') return `${value}%`
  if (format === 'decimal') return value.toFixed(2)
  return value
}

export function statusColor(status) {
  if (status === 'LIVE') return 'var(--color-emerald)'
  if (status === 'FT') return 'var(--color-muted)'
  return 'var(--color-electric)'
}

export function ratingColor(r) {
  if (r >= 7.5) return 'var(--color-emerald)'
  if (r >= 6.5) return 'var(--color-electric)'
  return 'var(--color-amber)'
}

/**
 * A match only counts as "live" if its status says so AND kickoff has actually
 * passed — guards against upstream data mistakenly tagging a fixture as LIVE
 * before it has started.
 */
export function isMatchLive(match) {
  if (match.status !== 'LIVE') return false
  if (match.kickoff && new Date(match.kickoff).getTime() > Date.now()) return false
  return true
}
