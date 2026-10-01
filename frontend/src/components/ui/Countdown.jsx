import { useLanguage } from '@/context/LanguageContext'
import { useNow } from '@/utils/clock'
import { countdownParts, countdownText } from '@/utils/countdown'

/**
 * Time left until kick-off — replaces the calendar date on upcoming matches.
 *
 *  variant="inline" (default): "in 2d 5h" — for cards and rows. Turns amber in
 *                              the last hour so imminent games stand out.
 *  variant="hero":             big Days / Hours / Min (/ Sec) tiles for the
 *                              match page. Ticks every second.
 */
const STALE_AFTER_MS = 3 * 60 * 60 * 1000

export default function Countdown({ kickoff, variant = 'inline', className = '', fallback = null }) {
  const { t } = useLanguage()
  const now = useNow(variant === 'hero')
  const parts = countdownParts(kickoff, now)
  if (!parts) return null
  // Kick-off was hours ago but the match still isn't marked started (postponed,
  // stale data): "Starting soon" would be a lie, so show the plain date instead.
  if (parts.over && fallback != null && -parts.ms > STALE_AFTER_MS) return fallback

  if (variant === 'hero') {
    if (parts.over) {
      return <p className={`font-display text-lg font-semibold text-[var(--color-amber)] ${className}`}>{t('countdown.startingSoon')}</p>
    }
    const segments = [
      parts.days > 0 && { key: 'days', value: parts.days },
      { key: 'hours', value: parts.hours },
      { key: 'minutes', value: parts.minutes },
      // Seconds only matter once we're inside the last day.
      parts.days === 0 && { key: 'seconds', value: parts.seconds },
    ].filter(Boolean)
    const urgent = parts.days === 0 && parts.hours === 0
    return (
      <div className={`text-center ${className}`} role="timer" aria-live="off">
        <p className="mb-2 text-sm text-[var(--color-muted)]">{t('countdown.startsIn')}</p>
        <div className="flex items-stretch justify-center gap-2">
          {segments.map((seg) => (
            <div key={seg.key} className="min-w-[3.75rem] rounded-2xl bg-[color-mix(in_srgb,var(--color-white)_7%,transparent)] px-2 py-2.5">
              <p className="font-display text-2xl font-bold leading-none tabular-nums" style={{ color: urgent ? 'var(--color-amber)' : undefined }}>
                {String(seg.value).padStart(2, '0')}
              </p>
              <p className="mt-1 text-[0.6875rem] text-[var(--color-muted)]">{t(`countdown.${seg.key}`)}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const { text, urgent } = countdownText(parts, t)
  return (
    <span className={`font-semibold tabular-nums ${className}`} style={{ color: urgent ? 'var(--color-amber)' : 'var(--color-emerald)' }}>
      {parts.over ? text : t('countdown.in', { time: text })}
    </span>
  )
}
