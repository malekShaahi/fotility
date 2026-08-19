import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, ArrowLeft, CheckCircle2, Target, Zap } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import useGamification from '@/hooks/useGamification'
import LevelProgress from '@/components/profile/LevelProgress'
import MissionProgress from '@/components/profile/MissionProgress'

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
  return (
    <GlassCard className="p-6 text-center" tilt={false}>
      <p className="text-sm text-[var(--color-muted)]">Unable to load challenges.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-xl bg-white/5 px-4 py-2 text-sm font-medium text-[var(--color-emerald)] transition hover:bg-white/10"
      >
        Try again
      </button>
    </GlassCard>
  )
}

function EmptyState() {
  return (
    <GlassCard className="p-8 text-center" tilt={false}>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--color-primary-a10)]">
        <Target className="h-5 w-5 text-[var(--color-emerald)]" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">No active challenges</h3>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        Check back later for new daily challenges. Complete them to earn XP and level up.
      </p>
    </GlassCard>
  )
}

function SummaryCard({ level, xp, nextLevelXp, progress, missions }) {
  const active = missions.filter((m) => !m.completed)
  const completed = missions.filter((m) => m.completed)
  const totalReward = active.reduce((sum, m) => sum + m.reward, 0)
  const completedReward = completed.reduce((sum, m) => sum + m.reward, 0)

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold">{active.length}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Active</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-emerald)]">{completed.length}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">Completed</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-electric)]">{totalReward}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">XP Available</p>
      </div>
      <div className="rounded-2xl border border-white/5 bg-white/[.03] px-3 py-3 text-center">
        <p className="font-display text-xl font-bold text-[var(--color-cyan)]">{completedReward}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">XP Earned</p>
      </div>
    </div>
  )
}

export default function Challenges() {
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
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Profile
          </Link>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--color-primary-a10)] text-[var(--color-emerald)]">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight">Challenges</h1>
              <p className="text-sm text-[var(--color-muted)]">Track your XP, level, and daily missions.</p>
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
              <h2 className="font-display text-lg font-semibold">Daily Missions</h2>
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
                    In Progress ({active.length})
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
                    Completed ({completed.length})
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
                          ? 'All missions completed! Great work.'
                          : 'No completed missions yet. Keep going!'}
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
                <p className="text-sm font-medium">How challenges work</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                  Complete daily missions like exploring teams and players to earn XP.
                  As you accumulate XP, you will level up and unlock new milestones.
                  Challenges refresh daily, so check back often.
                </p>
              </div>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  )
}
