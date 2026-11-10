import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { api } from '@/services/api'
import useMatchSocket from '@/hooks/useMatchSocket'
import { mapMatchDetail } from '@/services/matchDetailMapper'
import { mergeMatchDetail } from '@/pages/MatchDetails'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import useGamification from '@/hooks/useGamification'
import useDocumentMeta from '@/hooks/useDocumentMeta'
import { useGoalCelebration } from '@/hooks/useGoalCelebration'
import GoalCelebration from '@/components/animations/GoalCelebration'
import MLineups from '../MLineups'
import MLiveCard, { EventTally, MotmCard } from '../MLiveCard'
import HeadToHead from '@/components/match/HeadToHead'
import MomentumChart from '@/components/match/MomentumChart'
import PredictionWidget from '@/components/match/PredictionWidget'
import UserPrediction from '@/components/match/UserPrediction'
import FactsSection from '@/components/match/FactsSection'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { sanitizeNumber } from '@/utils/formatters'
import { ICardIcon, IChevron, IClock, IRepeat, IShare, IWhistle, IFlag, SoccerBall, IUsers } from '../icons'
import { Crest, Empty, IconBtn, LivePill, MHeader, MTabs, Score, SectionHead, Skel, StatRow, useGoBack } from '../ui'
import { fmtDay, fmtTime } from '../util'

const PERIOD = ['half', 'full-time', 'extra-time', 'shootout', 'period']

function pickKeyStats(stats) {
  const text = (s) => `${s?.key ?? ''} ${s?.title ?? ''}`
  const order = [/possess/i, /shots?.*(on|target)|on_target|on target/i, /total.?shots|^shots?$|shots$/i, /corner/i, /foul/i]
  const picked = []
  order.forEach((re) => {
    const f = stats.find((s) => re.test(text(s)) && !picked.includes(s))
    if (f) picked.push(f)
  })
  stats.forEach((s) => { if (picked.length < 5 && !picked.includes(s)) picked.push(s) })
  return picked.slice(0, 5)
}

function EventRow({ e, homeName, awayName, t }) {
  const type = e?.type
  if (PERIOD.includes(type)) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 20px' }}>
        <span className="m-status" style={{ height: 26, padding: '0 12px', fontSize: 12 }}>{e?.text || e?.minute}</span>
      </div>
    )
  }
  const goal = type === 'goal' || type === 'penalty-goal' || type === 'own-goal'
  const teamName = e?.team === 'home' ? homeName : e?.team === 'away' ? awayName : ''
  let icon = <IWhistle size={14} />
  let title = e?.text || ''
  if (goal) { icon = <SoccerBall size={15} />; title = type === 'own-goal' ? t('mobile.ev.ownGoal') : type === 'penalty-goal' ? t('mobile.ev.penGoal') : t('mobile.ev.goal') }
  else if (type === 'yellow') { icon = <ICardIcon size={11} color="#F5B942" />; title = t('mobile.ev.yellow') }
  else if (type === 'red') { icon = <ICardIcon size={11} color="#E94B4B" />; title = t('mobile.ev.red') }
  else if (type === 'sub') { icon = <IRepeat size={14} style={{ color: 'var(--m-green-ink)' }} />; title = t('mobile.ev.sub') }
  else if (type === 'var') { icon = <IFlag size={14} />; title = 'VAR' }
  else if (type === 'penalty-miss') { title = t('mobile.ev.penMiss') }
  return (
    <div className={`m-tl-row${goal ? ' goal' : ''}`}>
      <span className="m-tl-min">{e?.minute}</span>
      <span className="m-tl-node"><span className="m-tl-dot">{icon}</span></span>
      <div>
        <div className="m-tl-title">{title}</div>
        {type === 'sub' ? (
          <div className="m-tl-sub" style={{ lineHeight: 1.7 }}>
            {e?.playerIn ? <div style={{ color: 'var(--m-green-ink)', fontWeight: 700 }}>▲ {e.playerIn}</div> : null}
            {e?.player ? <div>▼ {e.player}</div> : null}
          </div>
        ) : e?.player ? <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--m-ink)' }}>{e.player}</div> : null}
        {teamName ? <div className="m-tl-sub">{teamName}</div> : null}
      </div>
    </div>
  )
}

export default function MMatchDetails() {
  const { id } = useParams()
  const matchId = Number(id)
  const { t, language } = useLanguage()
  const { loggedIn } = useAuth()
  const toast = useToast()
  const { reportActivity } = useGamification()
  const goBack = useGoBack('/matches')
  const [tab, setTab] = useState('summary')
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [h2hPage, setH2hPage] = useState(1)
  const [h2hLoading, setH2hLoading] = useState(false)
  const [h2hData, setH2hData] = useState(null)
  const [h2hMeta, setH2hMeta] = useState(null)
  const h2hRequested = useRef(false)
  const reported = useRef(false)

  useEffect(() => {
    if (!loggedIn || !matchId || reported.current) return
    reported.current = true
    reportActivity({ type: 'match_view', targetId: matchId }).catch(() => {})
  }, [loggedIn, matchId, reportActivity])

  const fetchDetail = useCallback((mid) => {
    api.getMatchDetail(mid)
      .then((res) => { const m = mapMatchDetail(res); if (!m) setError(true); else setDetail(m) })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setTab('summary'); setDetail(null); setError(false); setLoading(true)
    setH2hData(null); setH2hMeta(null); setH2hPage(1); h2hRequested.current = false; reported.current = false
    fetchDetail(matchId)
  }, [matchId, fetchDetail])

  useEffect(() => {
    if (tab !== 'h2h' || !matchId || h2hRequested.current) return
    h2hRequested.current = true
    setH2hLoading(true)
    api.getMatchH2H(matchId, { page: h2hPage, limit: 10 })
      .then((res) => {
        const mapped = mapMatchDetail(res)
        if (mapped?.h2h) setH2hData(mapped.h2h)
        setH2hMeta(res?.pagination || res?.meta || res?.data?.pagination || null)
      })
      .catch(() => setH2hData(null))
      .finally(() => setH2hLoading(false))
  }, [tab, matchId, h2hPage])

  const changeH2hPage = (p) => {
    setH2hPage(p); setH2hLoading(true)
    api.getMatchH2H(matchId, { page: p, limit: 10 })
      .then((res) => { const mapped = mapMatchDetail(res); if (mapped?.h2h) setH2hData(mapped.h2h); setH2hMeta(res?.pagination || res?.meta || res?.data?.pagination || null) })
      .catch(() => {})
      .finally(() => setH2hLoading(false))
  }

  useMatchSocket(matchId, (data) => {
    const payloadId = data?.matchId ?? data?.id ?? data?.general?.matchId ?? data?.MatchDetailData?.content?.general?.matchId ?? data?.data?.matchId ?? data?.data?.general?.matchId
    if (payloadId != null && String(payloadId) !== String(matchId)) return
    const mapped = mapMatchDetail(data)
    const mappedId = mapped?.general?.matchId
    if (mappedId != null && String(mappedId) !== String(matchId)) return
    if (mapped) { setDetail((cur) => mergeMatchDetail(cur, mapped)); setLoading(false) }
  })

  const { activeGoal } = useGoalCelebration(detail)

  const header = detail?.header ?? { home: {}, away: {}, status: {} }
  const general = detail?.general ?? {}
  const homeName = getLocalizedName(header.home, language) || t('mobile.home')
  const awayName = getLocalizedName(header.away, language) || t('mobile.away')
  useDocumentMeta(detail ? t('seo.matchTitle', { home: homeName, away: awayName }) : undefined, detail ? t('seo.matchDescription', { home: homeName, away: awayName }) : undefined)

  const started = !!header.status?.started
  const finished = !!header.status?.finished
  const live = !!(started && !finished)
  const stats = detail?.stats ?? []
  const events = detail?.events ?? []
  const keyStats = useMemo(() => pickKeyStats(stats), [stats])
  const reversed = useMemo(() => [...events].reverse(), [events])
  const h2h = h2hData || detail?.h2h || null
  const statusShort = header.status?.short || ''
  const minuteLabel = /\d/.test(statusShort) ? statusShort : ''

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: `${homeName} - ${awayName}`, url })
      else { await navigator.clipboard.writeText(url); toast.success(t('mobile.linkCopied')) }
    } catch { /* user cancelled */ }
  }

  const tabs = [
    { key: 'summary', label: t('mobile.tabSummary') },
    { key: 'stats', label: t('mobile.tabStats') },
    { key: 'lineups', label: t('mobile.tabLineups') },
    { key: 'h2h', label: t('mobile.tabH2H') },
    ...(detail?.facts ? [{ key: 'facts', label: t('mobile.tabInfo') }] : []),
  ]

  if (loading) {
    return (
      <div className="m-page">
        <div className="m-hero-dark" style={{ paddingBottom: 24 }}>
          <MHeader back fallback="/matches" title="" />
          <div style={{ padding: '8px 24px 24px', display: 'grid', gap: 16, justifyItems: 'center' }}><Skel w={80} h={22} r={999} /><Skel h={96} r={20} /></div>
        </div>
        <div className="m-sheet"><Skel h={200} r={20} /></div>
      </div>
    )
  }
  if (error || !detail) {
    return (
      <div className="m-page">
        <div className="m-hero-dark" style={{ paddingBottom: 24 }}><MHeader back fallback="/matches" title="" /></div>
        <div className="m-sheet"><div className="m-card"><Empty icon={SoccerBall} title={t('match.couldNotLoad')}>
          <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
            <button type="button" className="m-btn" onClick={() => { setError(false); setLoading(true); fetchDetail(matchId) }}>{t('mobile.retry')}</button>
            <button type="button" className="m-link" style={{ background: 'none', border: 0, fontFamily: 'inherit' }} onClick={goBack}>{t('common.back')}</button>
          </div>
        </Empty></div></div>
      </div>
    )
  }

  const scorers = (side) => (Array.isArray(side?.goalScorers) ? side.goalScorers : [])
  const homeScore = sanitizeNumber(header.home?.score, null)
  const awayScore = sanitizeNumber(header.away?.score, null)

  const TeamCol = ({ team, name }) => {
    const inner = (<><Crest team={team} size={64} /><span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4, textAlign: 'center' }}>{name}</span></>)
    return team?.id ? (
      <Link to={`/team/${team.id}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: '#fff', textDecoration: 'none', minWidth: 0, minHeight: 44 }}>{inner}</Link>
    ) : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 0 }}>{inner}</div>
  }
  const ScorerList = ({ list }) => (
    <div style={{ display: 'grid', gap: 2, justifyItems: 'center', minHeight: 4 }}>
      {list.map((g, i) => (
        <span key={i} style={{ fontSize: 11, color: 'rgba(255,255,255,.65)', lineHeight: 1.6 }}>
          {g.player}{g.type === 'own-goal' ? ' (OG)' : g.type === 'penalty-goal' ? ' (P)' : ''} <span className="m-num" style={{ color: 'rgba(255,255,255,.4)' }}>{g.minute}</span>
        </span>
      ))}
    </div>
  )

  return (
    <div className="m-page">
      <div className="m-hero-dark has-photo">
        <MHeader back fallback="/matches" title={`${homeName} - ${awayName}`} actions={<IconBtn onClick={share} label={t('mobile.share')}><IShare size={21} /></IconBtn>} />
        <AnimatePresence>{activeGoal && <GoalCelebration goal={activeGoal} color="#20C85A" />}</AnimatePresence>

        <div style={{ padding: '8px 16px 20px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 24, marginBottom: 4 }}>
            {live ? <LivePill /> : finished ? <span className="m-status" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }}>{t('statusx.FT')}</span> : <span className="m-status" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }}>{t('mobile.upcomingStatus')}</span>}
          </div>
          <p style={{ margin: '0 0 16px', fontSize: 12, color: 'rgba(255,255,255,.55)' }}>
            {[general.leagueName, general.round].filter(Boolean).join(' · ')}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'start' }}>
            <TeamCol team={header.home} name={homeName} />
            <div style={{ paddingTop: 4, minWidth: 112 }}>
              {started ? (
                <>
                  <Score home={homeScore} away={awayScore} live={live} className="m-big-score m-hero-score" />
                  <div style={{ marginTop: 8 }}>
                    {live ? (minuteLabel ? <span className="m-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--m-green)' }}>{minuteLabel}</span> : <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--m-green)' }}>{t(`statusx.${statusShort.toUpperCase()}`) !== `statusx.${statusShort.toUpperCase()}` ? t(`statusx.${statusShort.toUpperCase()}`) : statusShort}</span>) : null}
                  </div>
                </>
              ) : (
                <>
                  <div className="m-num" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}>{fmtTime(general.kickoff, language) || '—'}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.65)', marginTop: 6 }}>{fmtDay(general.kickoff, language)}</div>
                </>
              )}
            </div>
            <TeamCol team={header.away} name={awayName} />
          </div>

          {started && (scorers(header.home).length > 0 || scorers(header.away).length > 0) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, marginTop: 12 }}>
              <ScorerList list={scorers(header.home)} /><span style={{ minWidth: 112 }} /><ScorerList list={scorers(header.away)} />
            </div>
          )}
          {(general.venue) ? <p style={{ margin: '16px 0 0', fontSize: 12, color: 'rgba(255,255,255,.5)', display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center' }}><IClock size={14} />{general.venue}</p> : null}
        </div>
        <MTabs items={tabs} value={tab} onChange={setTab} label={`${homeName} - ${awayName}`} />
      </div>

      <div className="m-sheet" style={{ marginTop: 0, borderRadius: 0, paddingTop: 16 }}>
        {tab === 'summary' && (
          <>
            {live ? <MLiveCard events={events} stats={stats} facts={detail.facts} header={header} statusShort={minuteLabel || statusShort} onSeeAll={() => document.getElementById('m-timeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} /> : null}
            {started ? <EventTally events={events} homeName={homeName} awayName={awayName} /> : null}
            {finished ? <MotmCard ratings={detail.playerRatings} lineups={detail.lineups} /> : null}
            <section className="m-section" id="m-timeline">
              <SectionHead title={t('mobile.timeline')} icon={IClock} />
              <div className="m-card" style={{ padding: 16 }}>
                {live && <div className="m-tl-live"><i />{t('mobile.liveUpdating')}</div>}
                {reversed.length ? (
                  <div className="m-timeline">{reversed.map((e, i) => <EventRow key={`${e?.sortMinute ?? i}-${e?.type}-${i}`} e={e} homeName={homeName} awayName={awayName} t={t} />)}</div>
                ) : <p className="m-body" style={{ textAlign: 'center', color: 'var(--m-ink-2)', margin: 0 }}>{started ? t('match.noEvents') : t('mobile.notStarted')}</p>}
              </div>
            </section>

            {keyStats.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.matchStats')} action={stats.length > keyStats.length ? t('mobile.seeAll') : null} onAction={() => setTab('stats')} />
                <div className="m-card" style={{ padding: 16 }}>{keyStats.map((s, i) => <StatRow key={s?.key ?? i} stat={s} />)}</div>
              </section>
            )}

            <section className="m-section">
              <SectionHead title={t('match.yourPrediction')} />
              <div className="m-card" style={{ padding: 16 }}>
                <UserPrediction matchId={id} home={header.home ?? {}} away={header.away ?? {}} status={header.status ?? {}} />
              </div>
            </section>

            {detail.prediction && (
              <section className="m-section">
                <SectionHead title={t('match.matchPrediction')} />
                <div className="m-card" style={{ padding: 16 }}><PredictionWidget prediction={detail.prediction} homeShort={homeName} awayShort={awayName} /></div>
              </section>
            )}

            {(general.venue || general.referee || general.attendance != null) && (
              <section className="m-section">
                <SectionHead title={t('mobile.matchInfo')} />
                <div className="m-card" style={{ overflow: 'hidden' }}>
                  {[[t('mobile.venue'), general.venue], [t('match.referee'), general.referee], [t('match.attendance'), general.attendance != null ? sanitizeNumber(general.attendance).toLocaleString() : null]].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="m-league-row" style={{ cursor: 'default', minHeight: 48, justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--m-ink-2)', fontSize: 13 }}>{k}</span><span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {tab === 'stats' && (
          <>
            <div className="m-card" style={{ padding: 16 }}>
              {stats.length ? stats.map((s, i) => <StatRow key={s?.key ?? i} stat={s} />) : <Empty icon={IClock} title={t('match.noStats')} />}
            </div>
            {detail.momentum?.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('match.momentum')} />
                <div className="m-card" style={{ padding: 16 }}><MomentumChart data={detail.momentum} homeShort={homeName} awayShort={awayName} /></div>
              </section>
            )}
          </>
        )}

        {tab === 'lineups' && (
          <div className="m-card">
            {detail.lineups ? <MLineups lineups={detail.lineups} ratings={detail.playerRatings} events={events} homeName={homeName} awayName={awayName} /> : <Empty icon={IUsers} title={t('match.lineupsNotAvailable')} />}
          </div>
        )}

        {tab === 'h2h' && (
          <>
            <div className="m-card" style={{ padding: 16, opacity: h2hLoading ? .6 : 1, transition: 'opacity .2s' }}>
              <HeadToHead data={h2h} homeTeam={{ id: header.home?.id, name: homeName }} awayTeam={{ id: header.away?.id, name: awayName }} />
            </div>
            {(h2hData?.matches?.length > 0 || h2hMeta) && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                <button type="button" className="m-btn secondary" disabled={h2hPage <= 1 || h2hLoading} style={{ height: 44, opacity: h2hPage <= 1 ? .4 : 1 }} onClick={() => changeH2hPage(Math.max(1, h2hPage - 1))}>{t('common.previous')}</button>
                <span className="m-cap" style={{ color: 'var(--m-ink-2)' }}>{h2hPage}{h2hMeta?.totalPages ? ` / ${h2hMeta.totalPages}` : ''}</span>
                <button type="button" className="m-btn secondary" disabled={h2hLoading || !(h2hMeta ? (h2hMeta.hasNextPage ?? h2hMeta.page < h2hMeta.totalPages) : h2hData?.matches?.length >= 10)} style={{ height: 44 }} onClick={() => changeH2hPage(h2hPage + 1)}>{t('common.next')}</button>
              </div>
            )}
          </>
        )}

        {tab === 'facts' && <FactsSection facts={detail.facts} />}
      </div>
    </div>
  )
}
