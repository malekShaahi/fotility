import { memo } from 'react'
import { sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'

const clampPercent = (value) => Math.min(100, Math.max(0, value))

/**
 * Compact level summary: Level + XP + progress toward the next level.
 *
 * Backend values are used as-is; this component only derives the presentation
 * percentage, which is clamped to [0, 100] so the bar width can never be
 * negative or overflow. When neither `nextLevelXp` nor `progress` is provided,
 * the bar is hidden (no invented algorithm, no misleading percentage).
 */
function LevelProgress({ level, xp, nextLevelXp, progress }) {
  const safeLevel = Math.max(1, Math.floor(sanitizeNumber(level, 1)) || 1)
  const safeXp = Math.max(0, sanitizeNumber(xp, 0))
  const next = nextLevelXp != null ? Math.max(0, sanitizeNumber(nextLevelXp, 0)) : null

  let pct = null
  if (progress != null) pct = clampPercent(sanitizeNumber(progress, 0))
  else if (next != null && next > 0) pct = clampPercent((safeXp / next) * 100)
  if (pct != null) pct = clampPercent(pct)

  const remaining = next != null ? Math.max(0, next - safeXp) : null
  const xpLabel = safeXp.toLocaleString()
  const nextLabel = next != null ? next.toLocaleString() : null

  const { t } = useLanguage()

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-2xl font-bold leading-none">{t('profile.levelLabel', { level: safeLevel })}</p>
        <p className="font-mono text-sm text-[var(--color-muted)]">{xpLabel} XP</p>
      </div>

      {pct != null ? (
        <>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[var(--color-muted)]">
            <span className="font-mono">
              {nextLabel != null ? `${xpLabel} / ${nextLabel} XP` : `${xpLabel} XP`}
            </span>
            {remaining != null && <span>{t('profile.xpLeft', { xp: remaining.toLocaleString() })}</span>}
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            aria-label={t('profile.levelLabel', { level: safeLevel })}
          >
            <div
              className="h-full rounded-full bg-[var(--color-emerald)] transition-[width] duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs text-[var(--color-muted)]">{t('profile.progressPending')}</p>
      )}
    </div>
  )
}

export default memo(LevelProgress)
