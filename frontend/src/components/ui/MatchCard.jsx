import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import TeamLogo from './TeamLogo'
import LiveBadge from './LiveBadge'
import GlassCard from './GlassCard'
import GoalFlash from '@/components/animations/GoalFlash'
import { useGoalFlash } from '@/hooks/useGoalFlash'
import { isMatchLive } from '@/utils/formatters'

export default function MatchCard({ match, compact = false }) {
  const navigate = useNavigate()
  const m = match ?? {}
  const isLive = isMatchLive(m)
  const isFT = m?.status === 'FT'
  const homeScore = m?.home?.score
  const awayScore = m?.away?.score
  const scorer = useGoalFlash(homeScore, awayScore, isLive)

  return (
    <GlassCard
      tilt={!compact}
      onClick={() => m?.id != null && navigate(`/match/${m.id}`)}
      whileTap={{ scale: 0.97 }}
      className={`cursor-pointer p-4 ${compact ? 'w-[240px] shrink-0' : 'w-full'}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-medium text-[var(--color-muted)] truncate">
          {m?.leagueName ?? ''}
        </span>
        {isLive ? (
          <LiveBadge minute={m?.minute ?? ''} />
        ) : (
          <span
            className="text-[11px] font-mono px-2 py-0.5 rounded-full"
            style={{
              color: isFT ? 'var(--color-muted)' : 'var(--color-electric)',
              background: isFT ? 'rgba(255,255,255,0.04)' : 'rgba(62,123,250,0.12)',
            }}
          >
            {m?.minute ?? ''}
          </span>
        )}
      </div>

      <TeamRow team={m?.home ?? {}} score={homeScore} isLive={isLive} />
      <TeamRow team={m?.away ?? {}} score={awayScore} isLive={isLive} />

      <GoalFlash show={!!scorer} color={scorer === 'away' ? 'var(--color-electric)' : 'var(--color-emerald)'} />
    </GlassCard>
  )
}

function TeamRow({ team, score, isLive }) {
  const t = team ?? {}
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <TeamLogo name={t?.name} src={t?.logo} size={24} />
        <span className="text-sm font-medium truncate">{t?.name ?? '—'}</span>
      </div>
      <motion.span
        key={score}
        initial={isLive ? { scale: 1.5, color: 'var(--color-emerald)' } : false}
        animate={{ scale: 1, color: 'var(--color-white)' }}
        transition={{ duration: 0.4 }}
        className="font-display font-semibold text-base tabular-nums"
      >
        {score ?? '-'}
      </motion.span>
    </div>
  )
}
