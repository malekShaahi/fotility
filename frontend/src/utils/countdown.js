/**
 * Countdown maths for upcoming matches.
 *
 * Returns null for an unusable date; `{ over: true }` once kick-off has
 * passed; otherwise whole days / hours / minutes / seconds remaining.
 */
export function countdownParts(kickoff, now = Date.now()) {
  const target = new Date(kickoff).getTime()
  if (!kickoff || !Number.isFinite(target)) return null
  const ms = target - now
  if (ms <= 0) return { over: true, ms }
  const total = Math.floor(ms / 1000)
  return {
    over: false,
    ms,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

/**
 * Compact text for lists, e.g. "2d 5h", "5h 20m", "20 min".
 * `t` is the i18n function; numbers stay Latin (like kick-off times elsewhere).
 * Returns { text, urgent } — `urgent` is true inside the last hour.
 */
export function countdownText(parts, t) {
  if (!parts) return { text: '', urgent: false }
  if (parts.over) return { text: t('countdown.startingSoon'), urgent: true }
  const { days, hours, minutes } = parts
  if (days >= 1) {
    return { text: hours > 0 ? t('countdown.dh', { d: days, h: hours }) : t('countdown.d', { d: days }), urgent: false }
  }
  if (hours >= 1) {
    return { text: minutes > 0 ? t('countdown.hm', { h: hours, m: minutes }) : t('countdown.h', { h: hours }), urgent: false }
  }
  if (minutes >= 1) return { text: t('countdown.m', { m: minutes }), urgent: true }
  return { text: t('countdown.lessThanMinute'), urgent: true }
}
