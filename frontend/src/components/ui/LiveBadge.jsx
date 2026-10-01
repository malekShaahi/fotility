/**
 * Status badge used across the app.
 *
 * Props:
 *   minute  — the status string to display (e.g. "23'", "HT", "ET", "LIVE")
 *   size    — 'sm' (cards/rail) | 'md' (hero/scoreboard)
 *
 * Behaviour:
 *   • If minute contains a digit (running clock) → show pulsing red dot + text
 *   • Otherwise (HT, ET, Break, Pen, Susp., Postp., AET, FT, Cancelled, …)
 *     → show a static muted badge with NO pulsing dot
 */
import { useLanguage } from '@/context/LanguageContext'

const STATUS_KEYS = {
  FT: 'statusx.FT', HT: 'statusx.HT', ET: 'statusx.ET', AET: 'statusx.AET', PEN: 'statusx.PEN',
  LIVE: 'statusx.LIVE', CANCELLED: 'statusx.CANCELLED', POSTPONED: 'statusx.POSTPONED', 'POSTP.': 'statusx.POSTPONED',
}

export default function LiveBadge({ minute = '', size = 'sm' }) {
  const { t } = useLanguage()
  const small = size === 'sm'
  const hasDigit = /\d/.test(minute)
  // "FT"/"HT" are football shorthand; spell them out for everyone else.
  const statusKey = STATUS_KEYS[String(minute).trim().toUpperCase()]
  const label = hasDigit || !statusKey ? minute : t(statusKey)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium ${
        small ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
      style={{
        background: hasDigit
          ? 'var(--color-danger-a12)'
          : 'color-mix(in srgb, var(--color-white) 6%, transparent)',
        color: hasDigit ? 'var(--color-red)' : 'var(--color-muted)',
        border: hasDigit
          ? '1px solid var(--color-danger-a25)'
          : '1px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
      }}
    >
      {hasDigit && (
        <span
          className="rounded-full animate-pulse-ring"
          style={{
            width: small ? 5 : 6,
            height: small ? 5 : 6,
            background: 'var(--color-red)',
          }}
        />
      )}
      {label}
    </span>
  )
}