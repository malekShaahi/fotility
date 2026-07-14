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
export default function LiveBadge({ minute = '', size = 'sm' }) {
  const small = size === 'sm'
  const hasDigit = /\d/.test(minute)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium ${
        small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
      style={{
        background: hasDigit
          ? 'rgba(255, 92, 114, 0.12)'
          : 'rgba(255,255,255,0.06)',
        color: hasDigit ? 'var(--color-red)' : 'var(--color-muted)',
        border: hasDigit
          ? '1px solid rgba(255, 92, 114, 0.25)'
          : '1px solid rgba(255,255,255,0.08)',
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
      {minute}
    </span>
  )
}