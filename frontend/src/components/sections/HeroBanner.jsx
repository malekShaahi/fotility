import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import TeamLogo from '@/components/ui/TeamLogo'
import LiveBadge from '@/components/ui/LiveBadge'
import GoalFlash from '@/components/animations/GoalFlash'
import { useGoalFlash } from '@/hooks/useGoalFlash'
import { isMatchLive, formatKickoff } from '@/utils/formatters'

export default function HeroBanner({ match }) {
  const navigate = useNavigate()
  const isLive = match ? isMatchLive(match) : false
  const scorer = useGoalFlash(match?.home?.score, match?.away?.score, isLive)
  if (!match) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      onClick={() => navigate(`/match/${match.id}`)}
      className="relative rounded-[28px] overflow-hidden cursor-pointer mb-6 lg:mb-8"
      style={{ border: '1px solid rgba(255,255,255,0.07)' }}
    >
      {/* Mesh gradient + moving spotlight backdrop */}
      <div className="absolute inset-0 bg-[var(--color-surface)]">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 60% at 15% 20%, rgba(18,226,154,0.28), transparent 60%), radial-gradient(60% 50% at 90% 10%, rgba(62,123,250,0.24), transparent 60%), radial-gradient(50% 50% at 50% 100%, rgba(139,92,246,0.18), transparent 60%)',
          }}
        />
        <motion.div
          className="absolute w-[380px] h-[380px] rounded-full blur-3xl"
          style={{ background: 'rgba(18,226,154,0.16)', top: '-10%', left: '-5%' }}
          animate={{ x: [0, 40, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="relative z-10 p-6 lg:p-9">
        <div className="flex items-center justify-center gap-2 mb-5">
          {isLive ? (
            <LiveBadge minute={match?.minute ?? ''} size="md" />
          ) : (
            <span
              className="text-xs font-mono px-2.5 py-1 rounded-full"
              style={{
                color: match?.status === 'FT' ? 'var(--color-muted)' : 'var(--color-electric)',
                background: match?.status === 'FT' ? 'rgba(255,255,255,0.06)' : 'rgba(62,123,250,0.12)',
              }}
            >
              {match?.status === 'FT' ? 'Full-time' : `Upcoming · ${formatKickoff(match?.kickoff)}`}
            </span>
          )}
          <span className="text-xs font-medium text-[var(--color-muted)]">
            {match?.leagueName ?? ''}{match?.leagueName && match?.round ? ' · ' : ''}{match?.round ?? ''}
          </span>
        </div>

        <div className="flex items-center justify-center gap-6 lg:gap-10 mx-auto max-w-xl">
          <TeamBlock team={match?.home ?? {}} />
          <div className="flex flex-col items-center gap-1 px-2">
            <div className="font-display text-4xl lg:text-5xl font-bold tabular-nums tracking-tight">
              {match?.home?.score ?? '-'} <span className="text-[var(--color-muted-dim)]">-</span> {match?.away?.score ?? '-'}
            </div>
            {match?.venue && (
              <span className="text-[11px] font-mono text-[var(--color-muted)]">{match.venue}</span>
            )}
          </div>
          <TeamBlock team={match?.away ?? {}} align="right" />
        </div>
      </div>

      <GoalFlash show={!!scorer} color={scorer === 'away' ? 'var(--color-electric)' : 'var(--color-emerald)'} />
    </motion.div>
  )
}

function TeamBlock({ team, align = 'left' }) {
  const t = team ?? {}
  return (
    <div className={`flex flex-col items-center gap-2 w-24 ${align === 'right' ? 'items-center' : ''}`}>
      <TeamLogo name={t.name} src={t.logo} size={44} />
      <span className="text-sm font-semibold text-center leading-tight">{t.name ?? '—'}</span>
    </div>
  )
}
