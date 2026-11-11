import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import TeamLogo from '@/components/ui/TeamLogo'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { isMatchLive, safeStat, sanitizeNumber } from '@/utils/formatters'
import { statTitleKey } from '@/utils/localizedTitles'
import { IChevron, IStar, IStarFill } from './icons'
import { fmtDay, fmtTime } from './util'

/* ---------- navigation helpers ---------- */
export function useGoBack(fallback = '/') {
  const navigate = useNavigate()
  return () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))
}

/* ---------- header ---------- */
/** Dark app header. Physical layout (back at the left, actions at the right)
 *  follows the design mockups and is identical in Persian and English. */
export function MHeader({ title, back = false, fallback = '/', actions = null, leading = null, transparent = false, onDark = true }) {
  const goBack = useGoBack(fallback)
  const { t, language } = useLanguage()
  return (
    <header className={`m-header${transparent ? ' is-transparent' : ''}`} style={onDark ? undefined : { background: 'var(--m-light)', color: 'var(--m-ink)' }}>
      <div className="m-header-row" style={{ direction: 'ltr' }}>
        <div style={{ minWidth: 44, display: 'flex' }}>
          {back ? (
            <button type="button" className={`m-iconbtn ${onDark ? '' : 'on-light'}`} onClick={goBack} aria-label={t('common.back')}>
              <IChevron size={24} />
            </button>
          ) : leading}
        </div>
        <h1 className="m-header-title" dir={language === 'fa' ? 'rtl' : 'ltr'} style={{ margin: 0 }}>{title}</h1>
        <div style={{ minWidth: 44, display: 'flex', justifyContent: 'flex-end', gap: 4 }}>{actions}</div>
      </div>
    </header>
  )
}

export function IconBtn({ children, label, onClick, to, filled = false, light = false }) {
  const cls = `m-iconbtn${filled ? ' filled' : ''}${light ? ' on-light' : ''}`
  if (to) return <Link to={to} className={cls} aria-label={label}>{children}</Link>
  return <button type="button" className={cls} onClick={onClick} aria-label={label}>{children}</button>
}

/* ---------- section ---------- */
export function SectionHead({ title, icon: Icon, action, to, onAction }) {
  return (
    <div className="m-section-head">
      <h2>{Icon ? <Icon size={20} style={{ color: 'var(--m-green-ink)' }} /> : null}{title}</h2>
      {action ? (to ? <Link className="m-link" to={to}>{action}</Link> : <button type="button" className="m-link" style={{ background: 'none', border: 0, fontFamily: 'inherit', cursor: 'pointer' }} onClick={onAction}>{action}</button>) : null}
    </div>
  )
}

export function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="m-empty">
      {Icon ? <div className="ico"><Icon size={26} /></div> : null}
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  )
}

export function Skel({ h = 64, r = 16, w = '100%', style }) {
  return <div className="m-skel" style={{ height: h, borderRadius: r, width: w, ...style }} />
}

/* ---------- tabs ---------- */
export function MTabs({ items, value, onChange, light = false, label }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current?.querySelector('[aria-selected="true"]')
    el?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [value])
  return (
    <div className={`m-tabs${light ? ' on-light' : ''}`} role="tablist" aria-label={label} ref={ref}>
      {items.map((it) => (
        <button key={it.key} role="tab" type="button" className="m-tab" aria-selected={value === it.key} onClick={() => onChange(it.key)}>
          {it.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- crest ---------- */
export function Crest({ team, size = 40, eager = false }) {
  const { language } = useLanguage()
  const name = getLocalizedName(team, language)
  return <TeamLogo name={name} src={team?.logo} size={size} eager={eager} />
}

/* ---------- score digit with a quick pop on change ---------- */
function Digit({ v, live }) {
  const prev = useRef(v)
  const [pop, setPop] = useState(false)
  useEffect(() => {
    if (prev.current !== v && live) {
      setPop(true)
      const id = setTimeout(() => setPop(false), 500)
      prev.current = v
      return () => clearTimeout(id)
    }
    prev.current = v
    return undefined
  }, [v, live])
  return <span className={pop ? 'm-score-pop' : ''} style={{ display: 'inline-block' }}>{v ?? '-'}</span>
}

export function Score({ home, away, live, className = 'm-big-score' }) {
  className = className || 'm-score'
  return (
    <span className={className}>
      <Digit v={home} live={live} /><span className="sep">-</span><Digit v={away} live={live} />
    </span>
  )
}

export function LivePill({ children = 'LIVE' }) {
  return <span className="m-live"><i />{children}</span>
}

/** "67'" / "HT" / "FT" label. */
export function statusLabel(m, t) {
  const s = String(m?.minute || m?.status || '').trim()
  const key = { FT: 'statusx.FT', HT: 'statusx.HT', ET: 'statusx.ET', AET: 'statusx.AET', PEN: 'statusx.PEN', CANCELLED: 'statusx.CANCELLED', POSTPONED: 'statusx.POSTPONED' }[s.toUpperCase()]
  return key ? t(key) : s
}

/* ---------- live match card (home / live list) ---------- */
export function LiveCard({ match, fav = false }) {
  const { language, t } = useLanguage()
  const m = match
  const live = isMatchLive(m)
  const label = statusLabel(m, t)
  return (
    <Link to={`/match/${m.id}`} className={`m-live-card m-press${live ? ' is-live' : ''}`} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12, minHeight: 24 }}>
        <span className="m-cap" style={{ color: 'var(--m-ink-2)', display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          {fav ? <IStarFill size={13} style={{ color: 'var(--m-green)' }} /> : null}
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.leagueName}</span>
        </span>
        {live ? <LivePill /> : <span className="m-status">{label}</span>}
      </div>
      <div className="m-match-grid">
        <div className="m-match-team">
          <Crest team={m.home} size={44} />
          <b>{getLocalizedName(m.home, language)}</b>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 84 }}>
          <Score home={m.home?.score} away={m.away?.score} live={live} />
          {live && label ? <span className="m-minute">{label}</span> : null}
        </div>
        <div className="m-match-team">
          <Crest team={m.away} size={44} />
          <b>{getLocalizedName(m.away, language)}</b>
        </div>
      </div>
    </Link>
  )
}

/* ---------- compact fixture row ---------- */
export function FixtureRow({ match, showDate = false, fav = false }) {
  const { language, t } = useLanguage()
  const m = match
  const upcoming = m.status === 'UPCOMING'
  const live = isMatchLive(m)
  const label = statusLabel(m, t)
  return (
    <Link to={`/match/${m.id}`} className={`m-fixture m-press${upcoming ? '' : ' finished'}`} style={{ textDecoration: 'none' }}>
      <div className="side">
        <Crest team={m.home} size={30} />
        <span>{getLocalizedName(m.home, language)}</span>
      </div>
      <div className="mid" style={live ? { color: 'var(--m-green-ink)' } : undefined}>
        {upcoming ? (
          <>
            <span>{fmtTime(m.kickoff, language)}</span>
            {showDate ? <small dir="auto">{fmtDay(m.kickoff, language, { day: 'numeric', month: 'short' })}</small> : null}
          </>
        ) : (
          <>
            <Score home={m.home?.score} away={m.away?.score} live={live} className="" />
            <small style={live ? { color: 'var(--m-green-ink)', fontWeight: 800 } : undefined}>{label}</small>
          </>
        )}
      </div>
      <div className="side away">
        <Crest team={m.away} size={30} />
        <span>{getLocalizedName(m.away, language)}</span>
      </div>
      {fav ? <span className="sr-only">★</span> : null}
    </Link>
  )
}

/* ---------- stat bar (match page) ---------- */
export function StatRow({ stat }) {
  const { t } = useLanguage()
  if (!stat || typeof stat !== 'object') return null
  const key = statTitleKey(stat)
  const title = (key && t(key)) || stat.title || '—'
  const home = sanitizeNumber(stat.home, 0)
  const away = sanitizeNumber(stat.away, 0)
  const total = Math.max(home + away, 1)
  const hp = (home / total) * 100
  const homeLeads = home >= away
  return (
    <div className="m-stat">
      <div className="m-stat-row">
        <b style={{ color: homeLeads ? 'var(--m-green-ink)' : 'var(--m-ink)' }}>{safeStat(home, stat.format)}</b>
        <span>{title}</span>
        <b style={{ color: !homeLeads ? 'var(--m-green-ink)' : 'var(--m-ink)', textAlign: 'end' }}>{safeStat(away, stat.format)}</b>
      </div>
      <div className="m-bar" aria-hidden="true">
        <i style={{ width: `${hp}%`, background: homeLeads ? 'var(--m-green)' : '#cdd3d1' }} />
        <i style={{ width: `${100 - hp}%`, background: !homeLeads ? 'var(--m-green)' : '#cdd3d1' }} />
      </div>
    </div>
  )
}

/* ---------- follow (star) button ---------- */
export function FollowStar({ id, name }) {
  const { loggedIn, refresh, isTeamFollowed } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [opt, setOpt] = useState(null)
  useEffect(() => { setOpt(null) }, [id])
  const following = opt !== null ? opt : isTeamFollowed(id)

  const toggle = async () => {
    if (!loggedIn) { navigate('/login', { state: { from: location, reason: 'follow' } }); return }
    if (busy) return
    const was = following
    setBusy(true); setOpt(!was)
    try {
      await (was ? api.unfollowTeam(id) : api.followTeam(id))
      toast.success(t(`follow.${was ? 'unfollowed' : 'followed'}Team`, { name }))
      refresh().catch(() => {})
    } catch (e) {
      setOpt(was); toast.error(friendlyMessage(e, t('follow.failed')))
    } finally { setBusy(false) }
  }
  return (
    <button type="button" className="m-iconbtn" onClick={toggle} aria-pressed={following} aria-label={t(following ? 'follow.unfollowAria' : 'follow.followAria', { name })} style={{ color: following ? '#F5B942' : '#fff', opacity: busy ? .6 : 1 }}>
      {following ? <IStarFill size={24} /> : <IStar size={24} />}
    </button>
  )
}
