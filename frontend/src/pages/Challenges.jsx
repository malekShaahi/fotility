import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Trophy, ArrowLeft, CheckCircle2, Target, Zap } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import useGamification from '@/hooks/useGamification'
import LevelProgress from '@/components/profile/LevelProgress'
import MissionProgress from '@/components/profile/MissionProgress'
import { useLanguage } from '@/context/LanguageContext'
import { useAuth } from '@/context/AuthContext'

function Skeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="skeleton h-8 w-48" />
      <div className="skeleton h-16 w-full rounded-2xl" />
      <div className="skeleton h-8 w-36" />
      <div className="skeleton h-16 w-full rounded-2xl" />
      <div className="skeleton h-16 w-full rounded-2xl" />
      <div className="skeleton h-16 w-full rounded-2xl" />
    </div>
  )
}

function ErrorState({ onRetry }) {
  const { t } = useLanguage()
  return (
    <GlassCard className="p-6 text-center" tilt={false}>
      <p className="text-sm text-[var(--color-muted)]">{t('challenges.unableToLoad')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-xl bg-white/5 px-4 py-2 text-sm font-medium text-[var(--color-emerald)] transition hover:bg-white/10"
      >
        {t('challenges.tryAgain')}
      </button>
    </GlassCard>
  )
}

function EmptyState() {
  const { t } = useLanguage()
  return (
    <GlassCard className="p-8 text-center" tilt={false}>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--color-primary-a10)]">
        <Target className="h-5 w-5 text-[var(--color-emerald)]" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">{t('challenges.noActive')}</h3>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        {t('challenges.noActiveDesc')}
      </p>
    </GlassCard>
  )
}

function SummaryCard({ level, xp, nextLevelXp, progress, missions }) {
  const { t } = useLanguage()
  const active = missions.filter((m) => !m.completed)
  const completed = missions.filter((m) => m.completed)
  const totalReward = active.reduce((sum, m) => sum + m.reward, 0)
  const completedReward = completed.reduce((sum, m) => sum + m.reward, 0)

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold">{active.length}</p>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">{t('challenges.active')}</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-emerald)]">{completed.length}</p>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">{t('challenges.completed')}</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-electric)]">{totalReward}</p>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">{t('challenges.xpAvailable')}</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-cyan)]">{completedReward}</p>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">{t('challenges.xpEarned')}</p>
      </div>
    </div>
  )
}

function ChallengesMember() {
  const { t } = useLanguage()
  const { level, xp, nextLevelXp, progress, missions, loading, error, refetch } = useGamification()
  const [tab, setTab] = useState('active')

  const active = missions.filter((m) => !m.completed)
  const completed = missions.filter((m) => m.completed)
  const displayed = tab === 'active' ? active : completed

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            to="/profile"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:text-[var(--color-emerald)]"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:-scale-x-100" /> {t('challenges.backToProfile')}
          </Link>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--color-primary-a10)] text-[var(--color-emerald)]">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h1 className="large-title">{t('challenges.title')}</h1>
              <p className="text-sm text-[var(--color-muted)]">{t('challenges.subtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Skeleton />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <>
          {/* Level Progress */}
          <GlassCard className="p-5 sm:p-6" tilt={false}>
            <LevelProgress level={level} xp={xp} nextLevelXp={nextLevelXp} progress={progress} />
          </GlassCard>

          {/* Summary Stats */}
          <SummaryCard
            level={level}
            xp={xp}
            nextLevelXp={nextLevelXp}
            progress={progress}
            missions={missions}
          />

          {/* Missions Tabs */}
          <GlassCard className="p-5 sm:p-6" tilt={false}>
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-4 w-4 text-[var(--color-emerald)]" />
              <h2 className="font-display text-lg font-semibold">{t('challenges.dailyMissions')}</h2>
            </div>

            {missions.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {/* Tab bar */}
                <div className="flex gap-1 rounded-xl border border-white/5 bg-white/[.02] p-1">
                  <button
                    type="button"
                    onClick={() => setTab('active')}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      tab === 'active'
                        ? 'bg-[var(--color-primary-a12)] text-[var(--color-emerald)]'
                        : 'text-[var(--color-muted)] hover:bg-white/[.04]'
                    }`}
                  >
                    {t('challenges.inProgress', { count: active.length })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('completed')}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      tab === 'completed'
                        ? 'bg-[var(--color-primary-a12)] text-[var(--color-emerald)]'
                        : 'text-[var(--color-muted)] hover:bg-white/[.04]'
                    }`}
                  >
                    {t('challenges.completedTab', { count: completed.length })}
                  </button>
                </div>

                {/* Mission list */}
                <div className="mt-3 divide-y divide-white/[.04]">
                  {displayed.map((mission, index) => (
                    <MissionProgress key={mission.id ?? index} {...mission} />
                  ))}
                  {displayed.length === 0 && (
                    <div className="py-8 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-[var(--color-emerald)]" />
                      <p className="mt-2 text-sm text-[var(--color-muted)]">
                        {tab === 'active'
                          ? t('challenges.allCompleted')
                          : t('challenges.noCompletedYet')}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </GlassCard>

          {/* Tip card */}
          <GlassCard className="p-4 sm:p-5" tilt={false}>
            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--color-primary-a8)] text-[var(--color-emerald)]">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{t('challenges.howItWorks')}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                  {t('challenges.howItWorksDesc')}
                </p>
              </div>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  )
}


/** Signed-out visitors get an explanation and a way in, instead of an unexplained redirect to a login form. */
function ChallengesGuest() {
  const { t } = useLanguage()
  const location = useLocation()
  const points = ['challengesGuest.point1', 'challengesGuest.point2', 'challengesGuest.point3']
  return (
    <div className="mx-auto max-w-lg">
      <GlassCard tilt={false} className="p-6 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--color-primary-a14)] text-[var(--color-emerald)]">
          <Trophy className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="large-title mt-4">{t('challengesGuest.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{t('challengesGuest.body')}</p>
        <ul className="mt-5 space-y-2.5 text-sm">
          {points.map((key) => (
            <li key={key} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-emerald)]" aria-hidden="true" />
              {t(key)}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/login" state={{ from: location, reason: 'challenges' }} className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-emerald)] px-5 text-sm font-semibold text-[#06070A] transition hover:brightness-110">
            {t('challengesGuest.cta')}
          </Link>
          <Link to="/register" state={{ from: location, reason: 'challenges' }} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-5 text-sm font-semibold transition hover:bg-white/5">
            {t('challengesGuest.create')}
          </Link>
        </div>
      </GlassCard>
    </div>
  )
}

export default function Challenges() {
  const { loggedIn, loading } = useAuth()
  if (loading) return null
  return loggedIn ? <ChallengesMember /> : <ChallengesGuest />
}
