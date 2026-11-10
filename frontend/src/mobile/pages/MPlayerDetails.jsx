import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import useGamification from '@/hooks/useGamification'
import useDocumentMeta from '@/hooks/useDocumentMeta'
import { friendlyMessage } from '@/utils/friendlyError'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { playerImageUrl } from '@/utils/images'
import { sanitizeNumber } from '@/utils/formatters'
import { IStar, IStarFill, IUser, SoccerBall } from '../icons'
import { Crest, Empty, MHeader, MTabs, SectionHead, Skel } from '../ui'
import { fmtDay } from '../util'

const unwrap = (d) => d?.player || d?.data?.player || d?.data || d?.result || d?.resualt || d
const first = (o, ...keys) => keys.map((k) => o?.[k]).find((v) => v !== undefined && v !== null && v !== '')
const ensureHex = (c) => (c && String(c).startsWith('#') ? c : c ? `#${c}` : '#20c85a')

// The Player endpoint sends the photo as `playerIcon` (sometimes without an extension).
const photoFrom = (p) => {
  const raw = p?.playerIcon || p?.imageUrl || p?.image || p?.photo || p?.playerImage
  if (!raw || typeof raw !== 'string') return ''
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(raw) ? raw : `${raw}.png`
}
const readDate = (d) => {
  if (!d) return ''
  if (typeof d === 'string') return d
  return d.$date || d.utcTime?.$date || d.utcTime || ''
}
const money = (v) => {
  if (v == null || !Number.isFinite(Number(v))) return '—'
  const n = Number(v)
  if (n >= 1e6) return `€${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`
  if (n >= 1e3) return `€${Math.round(n / 1e3)}k`
  return `€${n}`
}
const ratingBg = (r) => (r >= 7 ? '#20c85a' : r >= 6 ? '#f5b942' : '#e94b4b')

/** Where each position sits on a horizontal pitch (attack → right). Only real positions the player has played get a dot. */
const POS_SPOTS = [
  [/goalkeeper|\bgk\b/i, [7, 50]],
  [/(right).*(wing.?back)|\brwb\b/i, [34, 86]],
  [/(left).*(wing.?back)|\blwb\b/i, [34, 14]],
  [/(right).*back|\brb\b/i, [26, 84]],
  [/(left).*back|\blb\b/i, [26, 16]],
  [/centre.?back|center.?back|\bcb\b/i, [22, 50]],
  [/defensive.?mid|\bdm\b|\bcdm\b/i, [40, 50]],
  [/attacking.?mid|\bam\b|\bcam\b/i, [68, 50]],
  [/(right).*wing|\brw\b/i, [78, 84]],
  [/(left).*wing|\blw\b/i, [78, 16]],
  [/(right).*mid|\brm\b/i, [56, 84]],
  [/(left).*mid|\blm\b/i, [56, 16]],
  [/central.?mid|\bcm\b|midfield/i, [52, 50]],
  [/striker|forward|centre.?forward|center.?forward|\bst\b|\bcf\b|\bfw\b/i, [88, 50]],
]
const spotFor = (p) => {
  const text = `${p?.strPos?.label || ''} ${p?.strPosShort?.label || ''}`
  const hit = POS_SPOTS.find(([re]) => re.test(text))
  return hit ? hit[1] : null
}

function Face({ src, name }) {
  const [bad, setBad] = useState(!src)
  useEffect(() => { setBad(!src) }, [src])
  return (
    <>
      {!bad ? <img src={src} alt={name} width="112" height="112" decoding="async" onError={() => setBad(true)} /> : null}
      {bad ? <span className="fb"><IUser size={44} /></span> : null}
    </>
  )
}

function PlayerStar({ id, name }) {
  const { loggedIn, refresh, isPlayerFollowed } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [opt, setOpt] = useState(null)
  const following = opt !== null ? opt : isPlayerFollowed(id)
  const toggle = async () => {
    if (!loggedIn) { navigate('/login', { state: { from: location, reason: 'follow' } }); return }
    if (busy) return
    const was = following
    setBusy(true); setOpt(!was)
    try {
      await (was ? api.unfollowPlayer(id) : api.followPlayer(id))
      toast.success(t(`follow.${was ? 'unfollowed' : 'followed'}Player`, { name }))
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

function MatchRow({ m, language }) {
  const { t } = useLanguage()
  const date = readDate(m?.matchDate)
  const r = sanitizeNumber(m?.ratingProps?.rating, null)
  const body = (
    <>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m?.leagueName || t('player.match')}</div>
        <div className="m-cap" style={{ color: 'var(--m-ink-2)' }}>{date ? fmtDay(date, language, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}{m?.minutesPlayed != null ? ` · ${m.minutesPlayed}'` : ''}</div>
      </div>
      <span className="m-status" style={{ height: 24, fontSize: 12 }}>{m?.homeScore != null && m?.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '—'}</span>
      {r != null && r > 0 ? <span className="m-minute" style={{ background: ratingBg(r), minWidth: 36 }}>{r.toFixed(1)}</span> : <span style={{ width: 36 }} />}
    </>
  )
  const style = { display: 'flex', alignItems: 'center', gap: 10, minHeight: 56, padding: '8px 16px', borderBottom: '1px solid #f0f2f1', color: 'inherit', textDecoration: 'none' }
  return m?.id ? <Link to={`/match/${m.id}`} className="m-press" style={style}>{body}</Link> : <div style={style}>{body}</div>
}

export default function MPlayerDetails() {
  const { id } = useParams()
  const { t, language } = useLanguage()
  const { loggedIn } = useAuth()
  const { reportActivity } = useGamification()
  const [player, setPlayer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [tab, setTab] = useState('performance')
  const [reload, setReload] = useState(0)
  const reported = useRef(false)

  useEffect(() => {
    if (!loggedIn || !id || reported.current) return
    reported.current = true
    reportActivity({ type: 'player_view', targetId: Number(id) }).catch(() => {})
  }, [loggedIn, id, reportActivity])

  useEffect(() => {
    const c = new AbortController()
    setLoading(true); setError(false); setTab('performance'); reported.current = false
    api.getPlayer(id, c.signal)
      .then((d) => setPlayer(unwrap(d)))
      .catch((e) => { if (e.name !== 'AbortError') setError(true) })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [id, reload])

  const tc = player?.primaryTeam?.teamColors || {}
  const tint = ensureHex(tc.color)
  const name = getLocalizedName({ name: first(player, 'name', 'playerName', 'fullName'), nameFa: player?.nameFa }, language) || t('player.unknownPlayer')
  useDocumentMeta(player ? t('seo.playerTitle', { name }) : undefined, player ? t('seo.playerDescription', { name }) : undefined)

  const infoMap = useMemo(() => {
    const m = {}
    ;(player?.playerInformation || []).forEach((i) => {
      if (!i) return
      const k = (i.translationKey || i.title || '').toLowerCase()
      m[k] = i.value?.fallback ?? (i.value?.numberValue != null ? i.value.numberValue : i.value?.key)
    })
    return m
  }, [player])

  const age = infoMap.age_sentencecase
  const height = infoMap.height_sentencecase
  const foot = infoMap.preferred_foot
  const country = infoMap.country_sentencecase
  const shirt = infoMap.shirt
  const marketValue = infoMap.transfer_value
  const pd = player?.positionDescription || {}
  const mainPos = pd.primaryPosition?.label || ''
  const positions = pd.positions || []
  const league = player?.mainLeague || {}
  const stats = league.stats || []
  const recent = player?.recentMatches || []
  const values = player?.marketValues?.values || []
  const careers = player?.careerHistory?.careerItems || {}
  const senior = careers.senior?.teamEntries || []
  const national = careers['national team']?.teamEntries || []
  const teamName = player?.primaryTeam?.teamName || first(player, 'teamName') || player?.team?.name || ''
  const teamId = player?.primaryTeam?.teamId || player?.primaryTeam?.id || player?.teamId || player?.team?.id || ''
  const birth = readDate(player?.birthDate)
  const photo = photoFrom(player) || playerImageUrl(player?.id ?? player?.playerId ?? id)

  const findStat = (re) => stats.find((s) => re.test(s?.title || ''))
  const tiles = [
    [t('player.apps'), findStat(/appearances|matches played/i)?.value],
    [t('player.goalsLabel'), (findStat(/^goals?$/i) || findStat(/goals?/i))?.value],
    [t('player.assistsLabel'), findStat(/assists?/i)?.value],
    [t('player.rating'), findStat(/rating/i)?.value],
  ]
  const shownTitles = new Set(['appearances', 'matches played', 'goals', 'assists', 'fotmob rating', 'rating'])
  const extraStats = stats.filter((s) => s?.title && s.value != null && !shownTitles.has(String(s.title).toLowerCase())).slice(0, 8)

  const form = recent.map((m) => ({ m, r: sanitizeNumber(m?.ratingProps?.rating, null) })).filter((x) => x.r && x.r > 0).slice(0, 5).reverse()
  const spots = positions.map((p) => ({ p, at: spotFor(p) })).filter((x) => x.at)

  const tabs = [
    { key: 'performance', label: t('mobile.tabPerformance') },
    { key: 'info', label: t('mobile.tabInfo') },
    { key: 'matches', label: t('detailx.tabMatches') },
    { key: 'career', label: t('detailx.tabCareer') },
  ]

  if (loading) {
    return (
      <div className="m-page">
        <div className="m-hero-dark has-photo" style={{ paddingBottom: 24 }}>
          <MHeader back fallback="/search" title="" />
          <div style={{ padding: '8px 20px 24px', display: 'flex', gap: 14, alignItems: 'center' }}><div style={{ flex: 1, display: 'grid', gap: 10 }}><Skel h={26} w="70%" r={8} /><Skel h={16} w="50%" r={8} /></div><Skel h={112} w={112} r={28} /></div>
        </div>
        <div className="m-sheet"><Skel h={180} r={20} /></div>
      </div>
    )
  }
  if (error || !player) {
    return (
      <div className="m-page">
        <div className="m-hero-dark has-photo" style={{ paddingBottom: 24 }}><MHeader back fallback="/search" title="" /></div>
        <div className="m-sheet"><div className="m-card"><Empty icon={SoccerBall} title={error ? t('errors.generic') : t('player.notFound')}>
          {error ? <button type="button" className="m-btn" onClick={() => setReload((n) => n + 1)}>{t('mobile.retry')}</button> : null}
        </Empty></div></div>
      </div>
    )
  }

  const last = recent[0]
  return (
    <div className="m-page">
      <div className="m-hero-dark has-photo" style={{ paddingBottom: 40 }}>
        <MHeader back fallback="/search" title={name} actions={<PlayerStar id={id} name={name} />} />
        <div className="m-player-head" style={{ '--tint': tint }}>
          <div className="txt">
            <h2>{name}{shirt != null ? <span className="no m-num">{shirt}</span> : null}</h2>
            <p className="sub">{[mainPos, country].filter(Boolean).join(' · ')}</p>
            {teamName ? (
              <p className="sub" style={{ marginTop: 8 }}>
                {teamId ? <Link to={`/team/${teamId}`} style={{ color: '#fff', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}><Crest team={{ name: teamName, logo: `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}.png` }} size={22} />{teamName}</Link> : <b>{teamName}</b>}
                {player?.primaryTeam?.onLoan ? <span>· {t('detailx.loan')}</span> : null}
              </p>
            ) : null}
          </div>
          <div className="m-player-photo" style={{ '--tint': tint }}><Face src={photo} name={name} /></div>
        </div>
        <MTabs items={tabs} value={tab} onChange={setTab} label={name} />
      </div>

      <div className="m-factbar" role="list">
        <div role="listitem"><small>{t('player.age')}</small><b className="m-num">{age ?? '—'}</b></div>
        <div role="listitem"><small>{t('player.height')}</small><b className="m-num">{height ?? '—'}</b></div>
        <div role="listitem"><small>{t('player.preferredFoot')}</small><b>{foot ?? '—'}</b></div>
        <div role="listitem"><small>{t('detailx.marketValue')}</small><b className="m-num">{marketValue != null ? money(marketValue) : '—'}</b></div>
      </div>

      <div className="m-sheet" style={{ marginTop: 0, borderRadius: 0, paddingTop: 16 }}>
        {tab === 'performance' && (
          <>
            <section className="m-section">
              <SectionHead title={t('mobile.seasonStats')} />
              <div className="m-card" style={{ padding: 16 }}>
                {stats.length ? (
                  <>
                    {league.leagueName || league.season ? <p className="m-cap" style={{ margin: '0 0 12px', color: 'var(--m-ink-2)' }}>{[league.leagueName, league.season].filter(Boolean).join(' · ')}</p> : null}
                    <div className="m-statgrid">{tiles.map(([k, v]) => <div key={k}><small>{k}</small><b>{v ?? '—'}</b></div>)}</div>
                    {extraStats.length > 0 && (
                      <div style={{ marginTop: 12, marginInline: -16 }}>
                        {extraStats.map((s, i) => <div className="m-kv" key={i}><span>{s.title}</span><b className="m-num">{s.value}</b></div>)}
                      </div>
                    )}
                  </>
                ) : <p className="m-body" style={{ textAlign: 'center', color: 'var(--m-ink-2)', margin: 0 }}>{t('player.noSeasonStats')}</p>}
              </div>
            </section>

            {form.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.formTitle')} />
                <div className="m-card" style={{ padding: 16 }}>
                  <div className="m-formbars">
                    {form.map(({ m, r }, i) => {
                      const d = readDate(m?.matchDate)
                      const inner = (
                        <>
                          <b style={{ color: r >= 7 ? 'var(--m-green-ink)' : r >= 6 ? '#b9770e' : 'var(--m-danger)' }}>{r.toFixed(1)}</b>
                          <i className="bar" style={{ height: `${Math.max(8, ((r - 4) / 6) * 100)}%`, background: ratingBg(r) }} />
                          <small>{d ? fmtDay(d, language, { day: 'numeric', month: 'short' }) : ''}</small>
                        </>
                      )
                      return m?.id ? <Link key={m.id} to={`/match/${m.id}`}>{inner}</Link> : <div key={i}>{inner}</div>
                    })}
                  </div>
                  <p className="m-cap" style={{ margin: '10px 0 0', color: 'var(--m-ink-3)', textAlign: 'center' }}>{t('mobile.formHint')}</p>
                </div>
              </section>
            )}

            {spots.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.posMapTitle')} />
                <div className="m-card" style={{ padding: 12 }}>
                  <div className="m-posmap">
                    <svg viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true">
                      {(() => {
                        const ln = { fill: 'none', stroke: 'rgba(255,255,255,.4)', strokeWidth: 1.4, vectorEffect: 'non-scaling-stroke' }
                        return (
                          <>
                            <rect x="1.5" y="1.5" width="97" height="59" {...ln} />
                            <line x1="50" y1="1.5" x2="50" y2="60.5" {...ln} />
                            <circle cx="50" cy="31" r="8" {...ln} />
                            <rect x="1.5" y="17" width="15" height="28" {...ln} />
                            <rect x="83.5" y="17" width="15" height="28" {...ln} />
                          </>
                        )
                      })()}
                    </svg>
                    {spots.map(({ p, at }, i) => (
                      <span key={i} className={`dot${p.isMainPosition ? ' main' : ''}`} style={{ left: `${at[0]}%`, top: `${at[1] * 0.97 + 1.5}%` }} title={p.strPos?.label}>
                        {p.strPosShort?.label || ''}
                      </span>
                    ))}
                  </div>
                  <p className="m-cap" style={{ margin: '10px 0 0', color: 'var(--m-ink-2)', textAlign: 'center' }}>
                    {spots.filter((x) => x.p.occurences != null).map((x) => `${x.p.strPosShort?.label || x.p.strPos?.label}: ${t('common.occurrences', { count: x.p.occurences })}`).join(' · ')}
                  </p>
                </div>
              </section>
            )}

            {last && (
              <section className="m-section">
                <SectionHead title={t('mobile.lastMatch')} />
                <div className="m-card" style={{ overflow: 'hidden' }}><MatchRow m={last} language={language} /></div>
              </section>
            )}
          </>
        )}

        {tab === 'info' && (
          <>
            <div className="m-card" style={{ overflow: 'hidden' }}>
              {[
                [t('player.fullName'), name],
                [t('player.dateOfBirth'), birth ? fmtDay(birth, language, { year: 'numeric', month: 'long', day: 'numeric' }) : null],
                [t('player.country'), country],
                [t('detailx.currentClub'), teamName],
                [t('player.shirtNumber'), shirt != null ? `#${shirt}` : null],
                [t('player.captain'), player?.isCaptain ? t('common.yes') : null],
                [t('detailx.marketValue'), marketValue != null ? money(marketValue) : null],
              ].filter(([, v]) => v).map(([k, v]) => <div className="m-kv" key={k}><span>{k}</span><b>{v}</b></div>)}
            </div>
            {positions.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('detailx.positions')} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {positions.map((p, i) => (
                    <span key={i} className="m-chip" aria-pressed={!!p.isMainPosition} style={{ height: 36, cursor: 'default' }}>{p.strPos?.label || p.strPosShort?.label || '—'}</span>
                  ))}
                </div>
              </section>
            )}
            {values.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('player.marketValueHistory')} />
                <div className="m-card" style={{ overflow: 'hidden' }}>
                  <div className="m-kv"><span>{t('mobile.valueMin')}</span><b className="m-num">{money(Math.min(...values.map((v) => v.value || 0)))}</b></div>
                  <div className="m-kv"><span>{t('mobile.valueMax')}</span><b className="m-num">{money(Math.max(...values.map((v) => v.value || 0)))}</b></div>
                </div>
              </section>
            )}
          </>
        )}

        {tab === 'matches' && (
          <div className="m-card" style={{ overflow: 'hidden' }}>
            {recent.length ? recent.slice(0, 12).map((m, i) => <MatchRow key={m?.id || i} m={m} language={language} />) : <Empty icon={SoccerBall} title={t('player.noRecentMatches')} />}
          </div>
        )}

        {tab === 'career' && (
          <>
            {[[t('player.seniorCareer'), senior], [t('player.nationalTeam'), national]].filter(([, rows]) => rows.length).map(([title, rows]) => (
              <section className="m-section" key={title}>
                <SectionHead title={title} />
                <div className="m-card" style={{ overflowX: 'auto' }}>
                  <table className="m-table">
                    <thead><tr><th className="t">{t('player.team')}</th><th>{t('player.apps')}</th><th>{t('player.goals')}</th><th>{t('player.assists')}</th></tr></thead>
                    <tbody>
                      {rows.map((e, i) => {
                        const y1 = new Date(readDate(e?.startDate)).getFullYear()
                        const y2 = e?.active ? t('common.present') : new Date(readDate(e?.endDate)).getFullYear()
                        const period = [Number.isFinite(y1) ? y1 : '', Number.isFinite(y2) || e?.active ? y2 : ''].filter((x) => x !== '').join('–')
                        return (
                          <tr key={i}>
                            <td className="t"><div style={{ fontWeight: 600, fontSize: 13 }}>{e?.team || '—'}</div><div className="m-cap" style={{ color: 'var(--m-ink-3)' }}>{period}</div></td>
                            <td>{e?.appearances ?? '—'}</td><td>{e?.goals ?? '—'}</td><td>{e?.assists ?? '—'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
            {!senior.length && !national.length ? <div className="m-card"><Empty icon={SoccerBall} title={t('player.noCareerHistory')} /></div> : null}
          </>
        )}
      </div>
    </div>
  )
}
