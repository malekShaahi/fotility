import { memo } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import TeamLogo from './TeamLogo'
import LiveBadge from './LiveBadge'
import GlassCard from './GlassCard'
import GoalFlash from '@/components/animations/GoalFlash'
import { useGoalFlash } from '@/hooks/useGoalFlash'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { isMatchLive, formatKickoffDate, formatKickoffTime, sanitizeNumber } from '@/utils/formatters'
import Countdown from './Countdown'

const RedCardDots = memo(function RedCardDots({ count }) {
  const redCardsCount = Math.min(Math.max(Math.round(sanitizeNumber(count, 0)), 0), 5)
  if (!redCardsCount) return null
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${redCardsCount} red card${redCardsCount > 1 ? 's' : ''}`}
    >
      {Array.from({ length: redCardsCount }).map((_, i) => (
        <span
          key={i}
          className="inline-block w-2.5 h-2.5 rounded-sm"
          style={{ background: 'var(--color-red)' }}
        />
      ))}
    </span>
  )
})

const TeamRow = memo(function TeamRow({ team, score, isLive, isUpcoming, redCards, language }) {
  const t = team ?? {}
  const displayName = getLocalizedName(t, language) || '—'
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <TeamLogo name={t?.name} src={t?.logo} size={24} />
        <span className="text-sm font-medium truncate">{displayName}</span>
        <RedCardDots count={redCards} />
      </div>
      {!isUpcoming && (
        <motion.span
          key={score}
          initial={isLive ? { scale: 1.5, color: 'var(--color-emerald)' } : false}
          animate={{ scale: 1, color: 'var(--color-white)' }}
          transition={{ duration: 0.4 }}
          className="font-display font-semibold text-base tabular-nums"
        >
          {score ?? '-'}
        </motion.span>
      )}
    </div>
  )
})

function MatchCard({ match, compact = false }) {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const m = match ?? {}
  const isLive = isMatchLive(m)
  const isUpcoming = m?.status === 'UPCOMING'
  const homeScore = m?.home?.score
  const awayScore = m?.away?.score
  const scorer = useGoalFlash(homeScore, awayScore, isLive)

  return (
    <GlassCard
      tilt={!compact}
      onClick={() => m?.id != null && navigate(`/match/${m.id}`)}
      whileTap={{ scale: 0.97 }}
      className={`cursor-pointer ${compact ? 'w-[240px] shrink-0' : 'w-full'}`}
    >
      {/* Upcoming: date + time + competition ABOVE the teams */}
      {isUpcoming && (
        <div className="flex flex-col items-center pb-3 mb-1 border-b border-white/5">
          {m.kickoff && (
            <>
              <Countdown kickoff={m.kickoff} className="mb-0.5 text-xs" fallback={<span className="text-xs text-[var(--color-muted-dim)] mb-0.5">{formatKickoffDate(m.kickoff, language)}</span>} />
              <span className="text-sm font-display font-semibold">{formatKickoffTime(m.kickoff, language)}</span>
            </>
          )}
          {m.leagueName && (
            <span className="text-xs text-[var(--color-muted)] mt-1">{m.leagueName}</span>
          )}
        </div>
      )}

      <div className={`${isUpcoming ? 'pt-2' : 'pt-4'} px-4 pb-4`}>
        {/* Status row for started matches */}
        {!isUpcoming && (
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[var(--color-muted)] truncate">
              {m?.leagueName ?? ''}
            </span>
            <LiveBadge minute={m?.minute || m?.status || ''} />
          </div>
        )}

        <TeamRow
          team={m?.home ?? {}}
          score={homeScore}
          isLive={isLive}
          isUpcoming={isUpcoming}
          redCards={m?.home?.redCards}
          language={language}
        />
        <TeamRow
          team={m?.away ?? {}}
          score={awayScore}
          isLive={isLive}
          isUpcoming={isUpcoming}
          redCards={m?.away?.redCards}
          language={language}
        />
      </div>

      <GoalFlash
        show={!!scorer}
        color={scorer === 'away' ? 'var(--color-electric)' : 'var(--color-emerald)'}
      />
    </GlassCard>
  )
}

/**
 * Skip re-render when nothing user-visible changed. Match objects are rebuilt
 * on every poll/socket tick, so reference equality is not enough — compare
 * the fields that actually render.
 */
function matchPropsEqual(prev, next) {
  if (prev === next) return true
  const p = prev.match ?? {}
  const n = next.match ?? {}
  if (
    p.id !== n.id ||
    p.status !== n.status ||
    p.minute !== n.minute ||
    p.kickoff !== n.kickoff ||
    p.leagueName !== n.leagueName ||
    prev.compact !== next.compact
  ) {
    return false
  }
  for (const side of ['home', 'away']) {
    const a = p[side] ?? {}
    const b = n[side] ?? {}
    if (
      a.id !== b.id ||
      a.name !== b.name ||
      a.short !== b.short ||
      a.score !== b.score ||
      a.redCards !== b.redCards ||
      a.logo !== b.logo
    ) {
      return false
    }
  }
  return true
}

export default memo(MatchCard, matchPropsEqual)
