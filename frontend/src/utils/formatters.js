/** Sanitize a numeric value — never returns NaN.
 *  Returns the fallback when the input is null, undefined, or NaN. */
export function sanitizeNumber(value, fallback = 0) {
  const n = Number(value)
  return Number.isNaN(n) ? fallback : n
}

/** Format a percentage stat — never renders NaN.
 *  Returns '—' for null/undefined/NaN, otherwise 'X%'. */
export function safePercent(value) {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  return `${n}%`
}

/** Generic safe stat formatter — never renders NaN.
 *  Returns '—' for null/undefined/NaN, otherwise the number.
 *  For percentage format, appends '%' (or '—' if invalid).
 *  For decimal format, formats to 2 decimal places (or '—' if invalid). */
export function safeStat(value, format) {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  if (format === 'percentage') return `${n}%`
  if (format === 'decimal') return n.toFixed(2)
  return String(n)
}

export function initials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

// Locale used for date/time formatting. Persian gets Persian month/weekday
// names via the 'fa' locale, but keeps the Gregorian calendar and Latin
// digits — kickoff times and dates read as normal numbers, which keeps
// match info scannable instead of blindly converting every digit to
// Persian numerals (scores, minutes and stats are never localized here).
function localeFor(language) {
  return language === 'fa' ? 'fa-u-ca-gregory-nu-latn' : undefined
}

export function formatKickoff(iso, language) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(localeFor(language), { hour: '2-digit', minute: '2-digit' })
}

/** Full date + time for a kickoff, used when a match hasn't started yet
 *  and there's no score to show. */
export function formatKickoffFull(iso, language) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const locale = localeFor(language)
  const datePart = d.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
  const timePart = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  return `${datePart} · ${timePart}`
}

/** Format just the date portion for display above match cards. */
export function formatKickoffDate(iso, language) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(localeFor(language), { weekday: 'long', month: 'long', day: 'numeric' })
}

/** Format just the time portion for display above match cards. */
export function formatKickoffTime(iso, language) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(localeFor(language), { hour: '2-digit', minute: '2-digit' })
}

export function formatStat(value, format) {
  if (value === null || value === undefined) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  if (format === 'percentage') return `${n}%`
  if (format === 'decimal') return n.toFixed(2)
  return String(n)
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
 * A match is considered "live" if it has started but not finished and
 * not cancelled — regardless of whether the clock is running (HT, Break, etc.)
 * This is used for polling decisions, background themes, and layout logic.
 */
export function isMatchLive(match) {
  if (match.status === 'FT' || match.status === 'UPCOMING' || match.status === 'CANCELLED') return false
  if (match.status === 'LIVE') return true
  // For non-minute live statuses (HT, ET, Break, …) treat as live
  return !!match.kickoff && new Date(match.kickoff).getTime() <= Date.now()
}
