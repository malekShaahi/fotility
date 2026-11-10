import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { playerImageUrl } from '@/utils/images'
import { ICardIcon, IFlag, IRepeat, IUser, IWhistle, SoccerBall } from './icons'
import { Crest, StatRow } from './ui'

const PERIOD = ['half', 'full-time', 'extra-time', 'shootout', 'period']
const isPlay = (e) => e && !PERIOD.includes(e.type)
const ratingBg = (r) => (r >= 7 ? '#20c85a' : r >= 6 ? '#f5b942' : '#e94b4b')

/** Icon + colour + headline for one timeline event. */
function describe(e, t) {
  const type = e?.type
  if (type === 'goal' || type === 'penalty-goal' || type === 'own-goal') {
    return { icon: <SoccerBall size={18} />, tone: 'goal', title: type === 'own-goal' ? t('mobile.ev.ownGoal') : type === 'penalty-goal' ? t('mobile.ev.penGoal') : t('mobile.ev.goal') }
  }
  if (type === 'yellow') return { icon: <ICardIcon size={12} color="#F5B942" />, tone: 'yellow', title: t('mobile.ev.yellow') }
  if (type === 'red') return { icon: <ICardIcon size={12} color="#E94B4B" />, tone: 'red', title: t('mobile.ev.red') }
  if (type === 'sub') return { icon: <IRepeat size={16} />, tone: 'sub', title: t('mobile.ev.sub') }
  if (type === 'var') return { icon: <IFlag size={16} />, tone: 'var', title: 'VAR' }
  if (type === 'penalty-miss') return { icon: <SoccerBall size={18} />, tone: 'red', title: t('mobile.ev.penMiss') }
  return { icon: <IWhistle size={16} />, tone: 'sub', title: e?.text || '' }
}

function detail(e, t) {
  if (e?.type === 'sub') return [e.playerIn ? `▲ ${e.playerIn}` : null, e.player ? `▼ ${e.player}` : null].filter(Boolean).join('   ')
  if (e?.assist && (e.type === 'goal' || e.type === 'penalty-goal')) return `${e.player} · ${t('mobile.assistBy', { name: e.assist })}`
  return e?.player || ''
}

function Row({ e, team, t }) {
  const d = describe(e, t)
  return (
    <div className="m-live-row">
      <span className="min m-num">{e.minute}</span>
      <span className={`ico ${d.tone}`}>{d.icon}</span>
      <span className="txt"><b>{d.title}</b><small>{detail(e, t)}</small></span>
      {team ? <Crest team={team} size={22} /> : null}
    </div>
  )
}

/** Cards / substitutions counted per team — real numbers from the event list. */
export function EventTally({ events, homeName, awayName }) {
  const { t } = useLanguage()
  const rows = useMemo(() => {
    const c = { yellow: [0, 0], red: [0, 0], sub: [0, 0] }
    ;(events || []).forEach((e) => {
      if (!c[e?.type]) return
      if (e.team === 'home') c[e.type][0] += 1
      else if (e.team === 'away') c[e.type][1] += 1
    })
    return [
      ['yellow', t('mobile.yellows'), c.yellow, <ICardIcon key="y" size={12} color="#F5B942" />],
      ['red', t('mobile.reds'), c.red, <ICardIcon key="r" size={12} color="#E94B4B" />],
      ['sub', t('mobile.subsLabel'), c.sub, <IRepeat key="s" size={14} />],
    ]
  }, [events, t])
  if (!rows.some(([, , v]) => v[0] + v[1] > 0)) return null
  return (
    <div className="m-tally" aria-label={`${homeName} - ${awayName}`}>
      {rows.map(([k, label, v, icon]) => (
        <div key={k}>
          <span className="l">{icon}{label}</span>
          <b className="m-num">{v[0]} <i>–</i> {v[1]}</b>
        </div>
      ))}
    </div>
  )
}

/**
 * "Live Match" block for phones: latest event highlighted (flashes when a new
 * one arrives), added time / VAR chips, live stat bars and the last few events.
 * Everything is derived from data the match page already holds — no extra requests.
 */
export default function MLiveCard({ events, stats, facts, header, statusShort, onSeeAll }) {
  const { t } = useLanguage()
  const plays = useMemo(() => (events || []).filter(isPlay), [events])
  const last = plays[plays.length - 1]
  const teamOf = (e) => (e?.team === 'home' ? header.home : e?.team === 'away' ? header.away : null)

  // Flash the banner when a NEW event shows up (not on first render).
  const sig = last ? `${last.sortMinute}-${last.type}-${last.player}` : ''
  const prev = useRef(sig)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (prev.current !== sig && sig) {
      prev.current = sig
      setFlash(true)
      const id = setTimeout(() => setFlash(false), 1600)
      return () => clearTimeout(id)
    }
    prev.current = sig
    return undefined
  }, [sig])

  const added = (facts?.liveMatch || []).find((f) => f.kind === 'addedTime')
  const addedN = added?.value ? String(added.value).match(/\d+/)?.[0] : null
  const hasVar = (facts?.liveMatch || []).some((f) => f.kind === 'var')

  const pick = (re) => (stats || []).find((s) => re.test(`${s?.key ?? ''}`))
  const liveStats = [pick(/^BallPossesion$/i), pick(/^expected_goals$/i), pick(/^ShotsOnTarget$/i)].filter(Boolean)
  const feed = [...plays].reverse().slice(0, 5)
  const d = last ? describe(last, t) : null

  return (
    <section className="m-live-block" aria-label={t('mobile.liveMatch')}>
      <div className="m-live-head">
        <span className="t"><i />{t('mobile.liveMatch')}</span>
        {statusShort ? <span className="m-minute">{statusShort}</span> : null}
      </div>

      {last ? (
        <div className={`m-live-last ${d.tone}${flash ? ' m-flash' : ''}`} role="status" aria-live="polite">
          <span className={`ico ${d.tone}`}>{d.icon}</span>
          <div className="body">
            <small>{t('mobile.latestEvent')} · <span className="m-num">{last.minute}</span></small>
            <b>{d.title}</b>
            <span>{detail(last, t)}</span>
          </div>
          {teamOf(last) ? <Crest team={teamOf(last)} size={34} /> : null}
        </div>
      ) : <p className="m-live-empty">{t('mobile.waitingEvents')}</p>}

      {(addedN || hasVar) && (
        <div className="m-live-chips">
          {addedN ? <span className="chip warn">{t('mobile.addedTimeMin', { n: addedN })}</span> : null}
          {hasVar ? <span className="chip var">{t('mobile.varCheck')}</span> : null}
        </div>
      )}

      {liveStats.length > 0 && <div className="m-live-stats">{liveStats.map((s) => <StatRow key={s.key} stat={s} />)}</div>}

      {feed.length > 1 && (
        <div className="m-live-feed">
          <h3>{t('mobile.liveFeed')}</h3>
          {feed.map((e, i) => <Row key={`${e.sortMinute}-${e.type}-${i}`} e={e} team={teamOf(e)} t={t} />)}
          {plays.length > feed.length ? <button type="button" className="m-link" onClick={onSeeAll}>{t('mobile.seeFullTimeline')}</button> : null}
        </div>
      )}
    </section>
  )
}

/** Best-rated player of a finished match (highest FotMob rating in the payload). */
export function MotmCard({ ratings, lineups }) {
  const { t, language } = useLanguage()
  const best = useMemo(() => {
    const by = ratings?.byId || {}
    const ids = Object.keys(by)
    if (!ids.length || !lineups) return null
    const top = ids.reduce((a, b) => (Number(by[b]) > Number(by[a]) ? b : a), ids[0])
    const find = (team) => [...(team?.startXI || []), ...(team?.subs || [])].find((p) => String(p?.id) === String(top))
    const home = find(lineups.home)
    const p = home || find(lineups.away)
    if (!p) return null
    return { p, id: top, rating: Number(by[top]), side: home ? 'home' : 'away' }
  }, [ratings, lineups])
  const [bad, setBad] = useState(false)
  if (!best || !(best.rating > 0)) return null
  const name = getLocalizedName({ name: best.p.fullName || best.p.name, nameFa: best.p.nameFa }, language)
  return (
    <Link to={`/player/${best.id}`} className="m-motm m-press">
      <span className="av">{!bad ? <img src={playerImageUrl(best.id)} alt="" width="48" height="48" loading="lazy" decoding="async" onError={() => setBad(true)} /> : <IUser size={24} />}</span>
      <span className="n"><small>{t('mobile.motm')}</small><b>{name}</b></span>
      <span className="m-minute" style={{ background: ratingBg(best.rating), height: 26, minWidth: 44, fontSize: 13 }}>{best.rating.toFixed(1)}</span>
    </Link>
  )
}
