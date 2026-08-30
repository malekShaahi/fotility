import { useState, useEffect, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SoccerBall } from '@/components/ui/icons'
import TeamLogo from '@/components/ui/TeamLogo'
import LiveBadge from '@/components/ui/LiveBadge'
import GoalFlash from '@/components/animations/GoalFlash'
import { useGoalFlash } from '@/hooks/useGoalFlash'
import { isMatchLive, formatKickoffTime, sanitizeNumber } from '@/utils/formatters'
import { dayLabel } from '@/utils/dateGroups'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'

/**
 * Hero section for the home page.
 *
 * Props:
 *   matches  — array of mapped match objects to show
 *   loading  — true while data is fetching
 *
 * Behavior:
 *   - If multiple matches: carousel/slider
 *   - If exactly one: static display
 *   - If none: empty state
 *   - Upcoming matches show date + time ABOVE the match card
 */
export default function HeroBanner({ matches, loading }) {
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const list = Array.isArray(matches) ? matches : []
  const [idx, setIdx] = useState(0)
  const timerRef = useRef(null)

  // ALL hooks must be called before any conditional return (Rules of Hooks)
  const currentMatch = list[idx] ?? null
  const isLive = currentMatch ? isMatchLive(currentMatch) : false
  const isUpcoming = currentMatch?.status === 'UPCOMING'
  const isFinished = currentMatch?.status === 'FT'
  const isStarted = !isUpcoming && !isFinished
  const scorer = useGoalFlash(currentMatch?.home?.score, currentMatch?.away?.score, isLive, currentMatch?.id)

  // Auto-advance carousel every 6s
  const startTimer = useCallback(() => {
    clearInterval(timerRef.current)
    if (list.length <= 1) return
    timerRef.current = setInterval(() => {
      setIdx((i) => (i + 1) % list.length)
    }, 6000)
  }, [list.length])

  useEffect(() => {
    setIdx(0)
    startTimer()
    return () => clearInterval(timerRef.current)
  }, [list.length, startTimer])

  // ── Early returns (AFTER all hooks) ──

  if (loading) {
    return (
      <div className="relative rounded-[28px] overflow-hidden mb-6 lg:mb-8" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="absolute inset-0 bg-[var(--color-surface)]">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 15% 20%, var(--color-primary-a28), transparent 60%)' }} />
        </div>
        <div className="relative z-10 p-6 lg:p-9 flex flex-col items-center gap-5 animate-pulse">
          <div className="h-6 w-28 rounded-full bg-white/5" />
          <div className="flex items-center gap-8">
            <div className="w-16 h-16 rounded-full bg-white/5" />
            <div className="h-14 w-24 rounded-lg bg-white/5" />
            <div className="w-16 h-16 rounded-full bg-white/5" />
          </div>
        </div>
      </div>
    )
  }

  if (!list.length || !currentMatch) {
    return (
      <div
        className="relative rounded-[28px] overflow-hidden mb-6 lg:mb-8 flex flex-col items-center justify-center py-14 px-6 text-center"
        style={{ border: '1px solid rgba(255,255,255,0.07)', background: 'var(--color-surface)' }}
      >
        <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
          <SoccerBall className="w-6 h-6 text-[var(--color-muted)]" />
        </div>
        <p className="text-sm text-[var(--color-muted)]">{t('match.noMatchesScheduled')}</p>
        <p className="text-xs text-[var(--color-muted-dim)] mt-1">{t('match.checkBackLater')}</p>
      </div>
    )
  }

  const match = currentMatch

  return (
    <div className="relative mb-6 lg:mb-8">
      <motion.div
        key={match.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        onClick={() => match.id != null && navigate(`/match/${match.id}`)}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); match.id != null && navigate(`/match/${match.id}`) } }}
        role="button"
        tabIndex={match.id != null ? 0 : undefined}
        aria-label={match.id != null ? `View ${getLocalizedName(match.home, language) || 'home'} versus ${getLocalizedName(match.away, language) || 'away'}` : undefined}
        className="relative rounded-[28px] overflow-hidden cursor-pointer"
        style={{ border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {/* Mesh gradient backdrop */}
        <div className="absolute inset-0 bg-[var(--color-surface)]">
          <div
            className="absolute inset-0"
            style={{
              background:
                isLive
                  ? 'radial-gradient(70% 60% at 15% 20%, var(--color-danger-a18), transparent 60%), radial-gradient(60% 50% at 90% 10%, var(--color-primary-a22), transparent 60%)'
                  : 'radial-gradient(70% 60% at 15% 20%, var(--color-primary-a28), transparent 60%), radial-gradient(60% 50% at 90% 10%, var(--color-secondary-a24), transparent 60%), radial-gradient(50% 50% at 50% 100%, var(--color-accent-a18), transparent 60%)',
            }}
          />
          <div
            className="hero-blob absolute w-[380px] h-[380px] rounded-full"
            style={{
              '--blob-color': isLive ? 'var(--color-danger-a12)' : 'var(--color-primary-a16)',
              top: '-10%',
              left: '-5%',
            }}
          />
        </div>

        <div className="relative z-10 p-6 lg:p-9">
          {/* Status badge + league info */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {isLive ? (
              <LiveBadge minute={match?.minute || match?.status || ''} size="md" />
            ) : isFinished ? (
              <span className="text-xs font-semibold text-[var(--color-muted)] rounded-full px-3 py-1" style={{ background: 'rgba(255,255,255,0.05)' }}>FT</span>
            ) : null}
            {match?.leagueName && (
              <span className="text-xs font-medium text-[var(--color-muted)]">
                {match.leagueName}{match?.round ? ` · ${match.round}` : ''}
              </span>
            )}
          </div>

          {/* Upcoming: day label + time + competition ABOVE the teams */}
          {isUpcoming && match.kickoff && (
            <div className="flex flex-col items-center mb-5">
              <span className="text-xs font-medium text-[var(--color-emerald)] mb-0.5">{dayLabel(match.kickoff, language)}</span>
              <span className="text-xl font-display font-semibold tracking-tight">{formatKickoffTime(match.kickoff, language)}</span>
              {match?.leagueName && (
                <span className="text-xs text-[var(--color-muted)] mt-1">{match.leagueName}</span>
              )}
            </div>
          )}

          {/* Teams + Score */}
          <div className="flex items-center justify-center gap-6 lg:gap-10 mx-auto max-w-xl">
            <TeamBlock team={match?.home ?? {}} redCards={match?.home?.redCards} language={language} />
            <div className="flex flex-col items-center gap-1 px-2">
              {isUpcoming ? (
                <span className="font-display text-lg font-medium text-[var(--color-muted)] tracking-tight">{t('match.vs')}</span>
              ) : (
                <div className="font-display text-4xl lg:text-5xl font-bold tabular-nums tracking-tight">
                  {match?.home?.score ?? '-'} <span className="text-[var(--color-muted-dim)]">-</span> {match?.away?.score ?? '-'}
                </div>
              )}
              {match?.venue && (
                <span className="text-[11px] font-mono text-[var(--color-muted)]">{match.venue}</span>
              )}
            </div>
            <TeamBlock team={match?.away ?? {}} redCards={match?.away?.redCards} language={language} />
          </div>
        </div>

        <GoalFlash show={!!scorer} color={scorer === 'away' ? 'var(--color-electric)' : isLive ? 'var(--color-red)' : 'var(--color-emerald)'} />
      </motion.div>

      {/* Carousel indicators + navigation */}
      {list.length > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i - 1 + list.length) % list.length); startTimer() }}
            aria-label={t('match.previousMatch')}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/5"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <ChevronLeft className="w-4 h-4 text-[var(--color-muted)] rtl:-scale-x-100" />
          </button>
          <div className="flex gap-1.5">
            {list.map((m, i) => (
              <button
                key={m?.id ?? i}
                onClick={(e) => { e.stopPropagation(); setIdx(i); startTimer() }}
                aria-label={`Show match ${i + 1} of ${list.length}`}
                aria-current={i === idx ? 'true' : undefined}
                className="rounded-full transition-all duration-300"
                style={{
                  width: i === idx ? 20 : 6,
                  height: 6,
                  background: i === idx ? 'var(--color-emerald)' : 'rgba(255,255,255,0.15)',
                }}
              />
            ))}
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i + 1) % list.length); startTimer() }}
            aria-label={t('match.nextMatch')}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/5"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <ChevronRight className="w-4 h-4 text-[var(--color-muted)] rtl:-scale-x-100" />
          </button>
        </div>
      )}
    </div>
  )
}

function TeamBlock({ team, redCards, align = 'left', language }) {
  const teamData = team ?? {}
  const displayName = getLocalizedName(teamData, language)
  const redCardsCount = Math.min(Math.max(Math.round(sanitizeNumber(redCards, 0)), 0), 5)
  return (
    <div className={`flex flex-col items-center gap-2 w-24 ${align === 'right' ? 'items-center' : ''}`}>
      <TeamLogo name={teamData.name} src={teamData.logo} size={44} />
      <div className="flex items-center gap-1 text-center leading-tight">
        <span className="text-sm font-semibold max-w-[100px] truncate">{displayName || '—'}</span>
        {redCardsCount > 0 && (
          <span className="inline-flex items-center" aria-label={`${redCardsCount} red card${redCardsCount > 1 ? 's' : ''}`}>
            {Array.from({ length: redCardsCount }).map((_, i) => (
              <span key={i} className="inline-block w-3 h-3 rounded" style={{ background: 'var(--color-red)' }} />
            ))}
          </span>
        )}
      </div>
    </div>
  )
}