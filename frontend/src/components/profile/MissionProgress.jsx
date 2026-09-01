import { memo } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'

/**
 * A single mission row: title, progress/target, reward and a progress bar.
 *
 * Progress is clamped to [0, target] (never negative, never above target).
 * `target = 0` is handled safely (bar at 100% only when completed, otherwise
 * 0%) so no division by zero or NaN width can occur. Completed missions get an
 * explicit icon + label — never color-only.
 */
function MissionProgress({ title, progress, target, reward, completed }) {
  const { t } = useLanguage()
  const safeTitle = String(title || t('challenges.dailyMissions'))
  const targetValue = Math.max(0, sanitizeNumber(target, 0))
  const progressValue =
    targetValue > 0 ? Math.min(targetValue, Math.max(0, sanitizeNumber(progress, 0))) : 0
  const safeReward = Math.max(0, sanitizeNumber(reward, 0))

  const pct =
    targetValue > 0 ? (progressValue / targetValue) * 100 : completed ? 100 : 0
  const pctClamped = Math.min(100, Math.max(0, pct))
  const max = targetValue > 0 ? targetValue : 100

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {completed && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-emerald)]" />}
          <p className={`truncate text-sm font-medium ${completed ? 'text-[var(--color-muted)]' : ''}`}>
            {safeTitle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-xs text-[var(--color-muted)]">
            {progressValue} / {targetValue}
          </span>
          {safeReward > 0 && (
            <span className="font-mono text-xs font-semibold text-[var(--color-emerald)]">
              +{safeReward} XP
            </span>
          )}
        </div>
      </div>
      <div
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={progressValue}
        aria-label={`${safeTitle} progress`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${
            completed ? 'bg-[var(--color-emerald-dim)]' : 'bg-[var(--color-emerald)]'
          }`}
          style={{ width: `${pctClamped}%` }}
        />
      </div>
      {completed && <p className="mt-1 text-xs font-medium text-[var(--color-emerald)]">{t('profile.missionCompleted')}</p>}
    </div>
  )
}

export default memo(MissionProgress)
