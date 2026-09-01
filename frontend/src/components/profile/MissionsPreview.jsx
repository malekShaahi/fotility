import { memo } from 'react'
import { ChevronRight } from 'lucide-react'
import MissionProgress from './MissionProgress'
import { useLanguage } from '@/context/LanguageContext'

const MAX_VISIBLE = 3

/**
 * Compact preview of the user's missions.
 *
 * Active missions are shown first and capped at three rows so the Profile
 * never renders a wall of mission cards. Completed missions never dominate the
 * page; when there are more missions (or any completed ones) a "View all
 * missions" action opens the full list in a modal.
 */
function MissionsPreview({ missions, onViewAll }) {
  const { t } = useLanguage()
  const all = Array.isArray(missions) ? missions : []
  if (all.length === 0) return null

  const active = all.filter((mission) => !mission.completed)
  const completedCount = all.length - active.length
  const visible = active.slice(0, MAX_VISIBLE)
  const showViewAll = active.length > MAX_VISIBLE || completedCount > 0

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-sm font-semibold">{t('profile.dailyMissions')}</h3>
        {completedCount > 0 && (
          <span className="font-mono text-xs text-[var(--color-muted)]">{completedCount} {t('profile.completed')}</span>
        )}
      </div>
      <div className="mt-1 divide-y divide-white/[.04]">
        {visible.map((mission, index) => (
          <MissionProgress key={mission.id ?? index} {...mission} />
        ))}
      </div>
      {showViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="mt-2 inline-flex items-center gap-1 rounded-lg px-1 py-1 text-xs font-medium text-[var(--color-emerald)] transition-colors hover:bg-white/5"
        >
          {t('profile.viewAllMissions')} <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export default memo(MissionsPreview)
