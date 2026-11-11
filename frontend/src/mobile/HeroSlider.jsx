import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'
import { useNow } from '@/utils/clock'
import { countdownParts, countdownText } from '@/utils/countdown'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { isMatchLive } from '@/utils/formatters'
import { IStarFill, SoccerBall } from './icons'
import { Crest, LivePill, Score, Skel, statusLabel } from './ui'
import { fmtDay, fmtTime } from './util'

const isToday = (iso) => {
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}

function Slide({ match: m, fav, first = false }) {
  const { t, language } = useLanguage()
  const now = useNow()
  const live = isMatchLive(m)
  const upcoming = m.status === 'UPCOMING'
  const parts = upcoming ? countdownParts(m.kickoff, now) : null
  const cd = parts ? countdownText(parts, t) : null
  const label = statusLabel(m, t)

  return (
    <Link to={`/match/${m.id}`} className="m-hero-slide m-press" aria-label={`${getLocalizedName(m.home, language)} - ${getLocalizedName(m.away, language)}`}>
      <div className="m-hero-league">
        {fav ? <IStarFill size={13} style={{ color: '#F5B942' }} /> : null}
        <span>{[m.leagueName, m.round].filter(Boolean).join(' · ')}</span>
      </div>

      <div className="m-hero-badge">
        {live ? (
          <LivePill />
        ) : cd ? (
          <span className={`m-hero-countdown${cd.urgent ? ' urgent' : ''}`}>
            {parts.over ? cd.text : t('mobile.startsInTime', { time: cd.text })}
          </span>
        ) : (
          <span className="m-status" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }}>{label}</span>
        )}
      </div>

      <div className="m-hero-grid">
        <div className="m-hero-team">
          <Crest team={m.home} size={56} eager={first} />
          <b>{getLocalizedName(m.home, language)}</b>
        </div>
        <div className="m-hero-mid">
          {upcoming ? (
            <>
              <span className="m-num m-hero-time">{fmtTime(m.kickoff, language) || '—'}</span>
              {!isToday(m.kickoff) ? <span className="m-hero-day">{fmtDay(m.kickoff, language, { weekday: 'short', day: 'numeric', month: 'short' })}</span> : null}
            </>
          ) : (
            <>
              <Score home={m.home?.score} away={m.away?.score} live={live} className="m-big-score m-hero-score" />
              {live && label ? <span className="m-num" style={{ fontSize: 15, fontWeight: 700, color: 'var(--m-green)' }}>{label}</span> : null}
            </>
          )}
        </div>
        <div className="m-hero-team">
          <Crest team={m.away} size={56} eager={first} />
          <b>{getLocalizedName(m.away, language)}</b>
        </div>
      </div>
    </Link>
  )
}

/**
 * Big home header: a swipeable slider of matches (live ones, otherwise the
 * not-started ones with a "starts in N hours" countdown), like the desktop hero.
 */
export default function HeroSlider({ matches, loading, isFav, empty }) {
  const { t, language } = useLanguage()
  const rtl = language === 'fa'
  const ref = useRef(null)
  const [idx, setIdx] = useState(0)
  const pausedUntil = useRef(0)
  const count = matches.length

  const widthOf = () => ref.current?.clientWidth || 1
  const goTo = useCallback((i) => {
    const el = ref.current
    if (!el) return
    el.scrollTo({ left: (rtl ? -1 : 1) * i * el.clientWidth, behavior: 'smooth' })
  }, [rtl])

  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const i = Math.round(Math.abs(el.scrollLeft) / widthOf())
    setIdx((cur) => (cur === i ? cur : Math.min(i, Math.max(count - 1, 0))))
  }

  // Back to the first slide when the list changes (e.g. live matches appear).
  useEffect(() => {
    setIdx(0)
    const el = ref.current
    if (el) el.scrollTo({ left: 0 })
  }, [count])

  // Auto-advance every 6s; a manual swipe pauses it for 12s. Respects reduced motion.
  useEffect(() => {
    if (count < 2) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const id = setInterval(() => {
      if (Date.now() < pausedUntil.current || document.hidden) return
      setIdx((cur) => { const next = (cur + 1) % count; goTo(next); return next })
    }, 6000)
    return () => clearInterval(id)
  }, [count, goTo])

  if (loading) return <div style={{ padding: '4px 16px 0' }}><Skel h={190} r={24} /></div>
  if (!count) {
    return (
      <div className="m-hero-empty">
        <SoccerBall size={30} />
        <b>{t('match.noMatchesScheduled')}</b>
        <span>{empty || t('match.checkBackLater')}</span>
      </div>
    )
  }

  return (
    <div className="m-hero-wrap">
      <div className="m-hero-track" ref={ref} onScroll={onScroll} onPointerDown={() => { pausedUntil.current = Date.now() + 12000 }} role="region" aria-roledescription="carousel" aria-label={t('mobile.upcoming')}>
        {matches.map((m, i) => <Slide key={m.id} match={m} fav={isFav(m)} first={i === 0} />)}
      </div>
      {count > 1 ? (
        <div className="m-hero-dots" role="tablist" aria-label={t('mobile.upcoming')}>
          {matches.map((m, i) => (
            <button key={m.id} type="button" role="tab" aria-selected={i === idx} aria-label={`${i + 1} / ${count}`} className={i === idx ? 'on' : ''} onClick={() => { pausedUntil.current = Date.now() + 12000; setIdx(i); goTo(i) }} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
