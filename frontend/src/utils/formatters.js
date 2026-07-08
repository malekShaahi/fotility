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
