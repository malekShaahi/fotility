import { useState } from 'react'
import { Trophy } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import useGamification from '@/hooks/useGamification'
import LevelProgress from './LevelProgress'
import MissionsPreview from './MissionsPreview'
import MissionsModal from './MissionsModal'
import { useLanguage } from '@/context/LanguageContext'

/** Skeleton sized close to the final content to avoid layout shift. */
function SectionSkeleton() {
  return (
    <div className="mt-4 space-y-3" aria-hidden>
      <div className="skeleton h-6 w-40" />
      <div className="skeleton h-1.5 w-full rounded-full" />
      <div className="skeleton h-3 w-28" />
      <div className="pt-1">
        <div className="skeleton h-4 w-32" />
      </div>
      <div className="skeleton h-12 w-full rounded-xl" />
      <div className="skeleton h-12 w-full rounded-xl" />
    </div>
  )
}

/** Subtle retry state — the Profile itself keeps working if this fails. */
function SectionError({ onRetry }) {
  const { t } = useLanguage()
  return (
    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.03] px-4 py-4">
      <p className="text-sm text-[var(--color-muted)]">{t('profile.progressUnavailable')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--color-emerald)] transition hover:bg-white/10"
      >
        {t('profile.tryAgain')}
      </button>
    </div>
  )
}

/**
 * Compact gamification card for the Profile: level summary + a preview of the
 * active daily missions, with a modal for the full list.
 */
export default function GamificationSection() {
  const { level, xp, nextLevelXp, progress, missions, loading, error, refetch } = useGamification()
  const [viewAllOpen, setViewAllOpen] = useState(false)
  const { t } = useLanguage()

  return (
    <GlassCard className="p-5 sm:p-6" tilt={false}>
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--color-primary-a10)] text-[var(--color-emerald)]">
          <Trophy className="h-4 w-4" />
        </span>
        <h2 className="font-display text-lg font-semibold">{t('profile.progress')}</h2>
      </div>

      {loading ? (
        <SectionSkeleton />
      ) : error ? (
        <SectionError onRetry={refetch} />
      ) : (
        <>
          <LevelProgress level={level} xp={xp} nextLevelXp={nextLevelXp} progress={progress} />
          {missions.length > 0 ? (
            <MissionsPreview missions={missions} onViewAll={() => setViewAllOpen(true)} />
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-white/10 px-4 py-5 text-center">
              <p className="text-sm text-[var(--color-muted)]">{t('profile.noActiveMissions')}</p>
              <p className="mt-0.5 text-xs text-[var(--color-muted-dim)]">
                {t('profile.noActiveMissionsDesc')}
              </p>
            </div>
          )}
        </>
      )}

      <MissionsModal open={viewAllOpen} missions={missions} onClose={() => setViewAllOpen(false)} />
    </GlassCard>
  )
}
