import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import TeamLogo from '@/components/ui/TeamLogo'
import LiveBadge from '@/components/ui/LiveBadge'
import GoalCelebration from '@/components/animations/GoalCelebration'
import { useGoalCelebration } from '@/hooks/useGoalCelebration'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { formatKickoffFull, sanitizeNumber } from '@/utils/formatters'

export default function Scoreboard({ detail }) {
  const { language, t } = useLanguage()
  const header = detail?.header ?? { home: {}, away: {}, status: {} }
  const general = detail?.general ?? {}

  const hasStarted = !!header?.status?.started
  const homeScore = sanitizeNumber(header?.home?.score, null)
  const awayScore = sanitizeNumber(header?.away?.score, null)
  const isLive = !!(header?.status?.started && !header?.status?.finished)

  const { activeGoal, highlightSide, scorePulseSide, goalColor } =
    useGoalCelebration(detail)

  return (
    <div
      className="match-scoreboard relative rounded-[28px] overflow-hidden mb-5"
      style={{ border: '1px solid rgba(255,255,255,0.07)' }}
    >
      {/* Background mesh */}
      <div className="absolute inset-0 bg-[var(--color-surface)]">
        <div
          className="absolute inset-0"
          style={{
            background: isLive
              ? 'radial-gradient(70% 60% at 20% 0%, var(--color-danger-a15), transparent 60%), radial-gradient(60% 50% at 90% 20%, var(--color-primary-a18), transparent 60%)'
              : 'radial-gradient(70% 60% at 20% 0%, var(--color-primary-a22), transparent 60%), radial-gradient(60% 50% at 90% 20%, var(--color-secondary-a20), transparent 60%)',
          }}
        />
      </div>

      {/* Goal celebration overlay */}
      <AnimatePresence>
        {activeGoal && <GoalCelebration goal={activeGoal} color={goalColor} />}
      </AnimatePresence>

      <div className="match-scoreboard-inner relative z-10 p-6 lg:p-8">
        {/* Status badge + league */}
        <div className="match-scoreboard-meta flex items-center justify-center gap-2 mb-6">
          <LiveBadge minute={header?.status?.short || ''} size="md" />
          <span className="text-xs text-[var(--color-muted)]">
            {general?.leagueName ?? ''}
            {general?.leagueName && general?.round ? ' · ' : ''}
            {general?.round ?? ''}
          </span>
        </div>

        {/* Teams + Score */}
        <div className="match-scoreboard-grid flex items-start justify-center gap-6 lg:gap-10 mx-auto max-w-lg" dir="ltr">
          <TeamCol
            team={header?.home ?? {}}
            scorers={header?.home?.goalScorers}
            side="home"
            highlight={highlightSide === 'home'}
            newScorer={scorePulseSide === 'home'}
            glowColor="var(--color-emerald)"
            redCards={header?.home?.redCards}
            language={language}
          />

          {hasStarted ? (
            <div className="scoreboard-score font-display text-5xl font-bold tabular-nums tracking-tight px-4 pt-2">
              <ScoreDigit
                value={homeScore}
                pulse={scorePulseSide === 'home'}
                accentColor="var(--color-emerald)"
              />
              <span className="scoreboard-score-separator text-[var(--color-muted-dim)] mx-1">-</span>
              <ScoreDigit
                value={awayScore}
                pulse={scorePulseSide === 'away'}
                accentColor="var(--color-electric)"
              />
            </div>
          ) : (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center px-4 pt-2"
            >
              <span className="text-[10px] uppercase tracking-wide text-[var(--color-muted)] mb-1.5">
                {t('match.kickoff')}
              </span>
              <span className="font-display text-lg lg:text-xl font-semibold tracking-tight text-center whitespace-nowrap">
                {formatKickoffFull(general?.kickoff, language)}
              </span>
            </motion.div>
          )}

          <TeamCol
            team={header?.away ?? {}}
            scorers={header?.away?.goalScorers}
            side="away"
            highlight={highlightSide === 'away'}
            newScorer={scorePulseSide === 'away'}
            glowColor="var(--color-electric)"
            redCards={header?.away?.redCards}
            language={language}
          />
        </div>

        {/* Venue info */}
        <div className="match-scoreboard-venue flex flex-wrap justify-center gap-x-5 gap-y-1.5 mt-7 text-[11px] font-mono text-[var(--color-muted)]">
          {general?.venue && <span>{general.venue}</span>}
          {general?.referee && <span>{t('match.referee')}: {general.referee}</span>}
          {general?.attendance != null && (
            <span>
              {sanitizeNumber(general.attendance).toLocaleString()} {t('match.attendance')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/* Score digit with goal-flash animation */
function ScoreDigit({ value, pulse, accentColor }) {
  return (
    <motion.span
      key={value}
      initial={pulse ? { scale: 1.35, color: accentColor } : false}
      animate={{ scale: 1, color: 'var(--color-white)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      className="inline-block"
    >
      {value ?? '-'}
    </motion.span>
  )
}

/* Team name block */
function TeamName({ name, redCards, fifaRank }) {
  const redCardsCount = Math.min(Math.max(Math.round(sanitizeNumber(redCards, 0)), 0), 5)
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1">
        <div className="text-sm font-semibold leading-tight hover:text-[var(--color-emerald)] transition-colors">{name}</div>
        {redCardsCount > 0 && (
          <span className="inline-flex items-center" aria-label={`${redCardsCount} red card${redCardsCount > 1 ? 's' : ''}`}>
            {Array.from({ length: redCardsCount }).map((_, i) => (
              <span key={i} className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--color-red)' }} />
            ))}
          </span>
        )}
      </div>
      {fifaRank != null && (
        <div className="text-[10px] font-mono text-[var(--color-muted)] mt-0.5">
          FIFA #{fifaRank}
        </div>
      )}
    </div>
  )
}

/* Team column with goal-glow, clickable team name + scorer list */
function TeamCol({ team, scorers, side, highlight, newScorer, glowColor, redCards, language }) {
  const name = getLocalizedName(team, language) || '—'
  const teamId = team?.id
  const fifaRank = team?.fifaRank
  const goals = Array.isArray(scorers) ? scorers : []

  const teamContent = (
    <>
      <TeamLogo name={name} src={team?.logo} size={48} />
      <TeamName name={name} redCards={redCards} fifaRank={fifaRank} />
    </>
  )

  return (
    <motion.div
      className="scoreboard-team relative flex flex-col items-center gap-2.5 w-28 rounded-2xl -m-2 p-2"
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          boxShadow: `0 0 28px color-mix(in srgb, ${glowColor} 20%, transparent), 0 0 56px color-mix(in srgb, ${glowColor} 7%, transparent)`,
        }}
        initial={false}
        animate={{ opacity: highlight ? 1 : 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />

      {/* Clickable team logo + name linking to team details */}
      {teamId ? (
        <Link to={`/team/${teamId}`} className="flex flex-col items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
          {teamContent}
        </Link>
      ) : (
        teamContent
      )}

      {/* Goal-scorer list */}
      {goals.length > 0 && (
        <div className="mt-1 space-y-0.5 w-full text-center">
          {goals.map((g, i) => {
            const isLast = i === goals.length - 1
            const shouldAnimate = isLast && newScorer
            return (
              <motion.div
                key={`${g.player ?? i}-${g.minute ?? i}`}
                className="text-[10px] leading-tight text-[var(--color-muted)] truncate"
                title={g?.player ? `${g.player} ${g.minute || ''}` : undefined}
                animate={shouldAnimate ? { opacity: [0, 1], x: [-10, 0] } : {}}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              >
                <span className={g?.type === 'own-goal' ? 'text-[var(--color-red)]' : ''}>
                  {g?.player || t('common.unknown', 'Unknown')}
                </span>
                {g?.type === 'own-goal' && (
                  <span className="text-[var(--color-red)] ms-0.5">(OG)</span>
                )}
                {g?.type === 'penalty-goal' && (
                  <span className="text-[var(--color-cyan)] ms-0.5">(P)</span>
                )}
                {g?.minute && (
                  <span className="font-mono text-[var(--color-muted-dim)] ms-0.5">
                    {g.minute}
                  </span>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
