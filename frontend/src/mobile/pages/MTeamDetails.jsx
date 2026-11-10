import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import useGamification from '@/hooks/useGamification'
import useDocumentMeta from '@/hooks/useDocumentMeta'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { playerImageUrl, teamLogoUrl } from '@/utils/images'
import { ICalendar, IChevron, ITrend, IUsers, SoccerBall, ITrophy } from '../icons'
import { Crest, Empty, FollowStar, MHeader, SectionHead, Skel, useGoBack } from '../ui'
import { summarizeTeam, leagueLogo } from '../hooks'
import { fmtDay, fmtTime } from '../util'

const unwrap = (d) => d?.team || d?.data?.team || d?.data || d?.result || d?.resualt || d

function resultOf(m) {
  if (!m?.finished || m.homeScore == null) return null
  const mine = m.isHome ? m.homeScore : m.awayScore
  const theirs = m.isHome ? m.awayScore : m.homeScore
  return mine > theirs ? 'w' : mine < theirs ? 'l' : 'd'
}

/** Best-effort extraction of key players from whatever the backend sends. */
function keyPlayers(team) {
  const out = []
  const groups = team?.squad?.squad || team?.squad
  if (Array.isArray(groups)) {
    groups.forEach((g) => {
      if (/coach/i.test(String(g?.title || g?.id || ''))) return
      ;(g?.members || []).forEach((p) => { if (p?.id && p?.name) out.push({ id: p.id, name: p.name }) })
    })
  }
  const top = team?.overview?.topPlayers || team?.topPlayers
  if (!out.length && top && typeof top === 'object') {
    Object.values(top).forEach((arr) => {
      if (Array.isArray(arr)) arr.forEach((p) => { const id = p?.id ?? p?.playerId; const name = p?.name ?? p?.playerName; if (id && name) out.push({ id, name }) })
    })
  }
  const seen = new Set()
  return out.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true))).slice(0, 4)
}

function PositionChart({ points }) {
  // points: chronological array of { pos, label }. Lower position number = higher on the chart.
  const W = 280, H = 96, padX = 8, padY = 10
  const max = Math.max(...points.map((p) => p.pos), 2)
  const min = Math.min(...points.map((p) => p.pos), 1)
  const span = Math.max(max - min, 1)
  const x = (i) => padX + (i * (W - padX * 2)) / Math.max(points.length - 1, 1)
  const y = (p) => padY + ((p - min) / span) * (H - padY * 2)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.pos).toFixed(1)}`).join(' ')
  const area = `${d} L${x(points.length - 1)} ${H} L${x(0)} ${H} Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="position history" style={{ display: 'block', direction: 'ltr' }}>
      <defs><linearGradient id="m-pos" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#20C85A" stopOpacity=".28" /><stop offset="1" stopColor="#20C85A" stopOpacity="0" /></linearGradient></defs>
      <path d={area} fill="url(#m-pos)" />
      <path d={d} fill="none" stroke="#20C85A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.pos)} r={i === points.length - 1 ? 4.5 : 2.8} fill={i === points.length - 1 ? '#20C85A' : '#fff'} stroke="#20C85A" strokeWidth="2" />)}
    </svg>
  )
}

export default function MTeamDetails() {
  const { id } = useParams()
  const { t, language } = useLanguage()
  const { loggedIn } = useAuth()
  const { reportActivity } = useGamification()
  const goBack = useGoBack('/search')
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [key, setKey] = useState(0)
  const reported = useRef(false)

  useEffect(() => {
    if (!loggedIn || !id || reported.current) return
    reported.current = true
    reportActivity({ type: 'team_view', targetId: Number(id) }).catch(() => {})
  }, [loggedIn, id, reportActivity])

  useEffect(() => {
    const c = new AbortController()
    setLoading(true); setError('')
    api.getTeam(id, c.signal)
      .then((d) => setTeam(unwrap(d)))
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message || 'error') })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [id, key])

  const details = team?.details || {}
  const name = getLocalizedName({ name: details.name || team?.name, nameFa: details.nameFa || team?.nameFa }, language) || ''
  useDocumentMeta(team ? t('seo.teamTitle', { name }) : undefined, team ? t('seo.teamDescription', { name }) : undefined)
  const logo = team?.teamLogo || details.teamLogo || teamLogoUrl(id)
  const place = [details.city, details.country].filter(Boolean).join(language === 'fa' ? '، ' : ', ')
  const sum = useMemo(() => (team ? summarizeTeam(team, id) : null), [team, id])
  const players = useMemo(() => keyPlayers(team), [team])

  const ranks = useMemo(() => [...(sum?.ranks || [])].sort((a, b) => String(a.seasonName || '').localeCompare(String(b.seasonName || ''))), [sum])
  const latest = ranks[ranks.length - 1]
  const prev = ranks[ranks.length - 2]
  const delta = latest && prev && latest.position && prev.position ? prev.position - latest.position : null
  const chart = ranks.filter((r) => r.position).slice(-8).map((r) => ({ pos: r.position, label: r.seasonName }))
  const next = sum?.next
  const lasts = (sum?.lasts || []).slice(0, 5)
  const stats = latest?.stats || {}
  const resLabel = { w: t('mobile.win'), d: t('mobile.draw'), l: t('mobile.loss') }

  return (
    <div className="m-page">
      <div className="m-hero-dark has-photo" style={{ paddingBottom: 56 }}>
        <MHeader back fallback="/search" title="" actions={team ? <FollowStar id={id} name={name} /> : null} />
        <div style={{ textAlign: 'center', padding: '4px 24px 0' }}>
          {loading ? (
            <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}><Skel w={96} h={96} r={999} /><Skel w={160} h={28} r={8} /></div>
          ) : (
            <>
              <div style={{ display: 'inline-grid', placeItems: 'center', width: 104, height: 104, borderRadius: 999, background: 'rgba(255,255,255,.06)', boxShadow: '0 0 0 1px rgba(255,255,255,.08), 0 12px 40px -8px rgba(32,200,90,.35)' }}>
                <Crest team={{ name, logo }} size={80} />
              </div>
              <h2 style={{ margin: '12px 0 4px', fontSize: 28, fontWeight: 800 }}>{name || '—'}</h2>
              <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,.65)' }}>{place || details.primaryLeagueName || ''}</p>
              {details.primaryLeagueId ? (
                <Link to={`/leagues/${details.primaryLeagueId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, height: 32, padding: '0 12px', borderRadius: 999, background: 'rgba(255,255,255,.08)', color: '#fff', textDecoration: 'none', fontSize: 12, fontWeight: 600 }}>
                  <img src={leagueLogo(details.primaryLeagueId)} alt="" width={16} height={16} onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  {details.primaryLeagueName}
                </Link>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div className="m-sheet">
        {loading ? (
          <div style={{ display: 'grid', gap: 16 }}><Skel h={120} r={20} /><Skel h={96} r={20} /><Skel h={160} r={20} /></div>
        ) : error || !team ? (
          <div className="m-card"><Empty icon={SoccerBall} title={error ? t('errors.generic') : t('team.notFound')}>
            {error ? <button type="button" className="m-btn" onClick={() => setKey((k) => k + 1)}>{t('mobile.retry')}</button> : <button type="button" className="m-btn" onClick={goBack}>{t('common.back')}</button>}
          </Empty></div>
        ) : (
          <>
            {/* next match */}
            {next && (
              <section className="m-section">
                <SectionHead title={t('mobile.nextMatch')} icon={ICalendar} />
                <Link to={next.id ? `/match/${next.id}` : '#'} className="m-card m-press" style={{ display: 'block', padding: 16, textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <div style={{ fontSize: 13, color: 'var(--m-ink-2)', fontWeight: 600 }}>{fmtDay(next.date, language)}</div>
                    <div className="m-num" style={{ fontSize: 22, fontWeight: 800 }}>{fmtTime(next.date, language)}</div>
                  </div>
                  <div className="m-match-grid">
                    <div className="m-match-team"><Crest team={{ name: next.homeName, logo: teamLogoUrl(next.homeId) }} size={44} /><b>{String(next.homeId) === String(id) ? name : next.homeName}</b></div>
                    <span style={{ color: 'var(--m-ink-3)', fontWeight: 700 }}>-</span>
                    <div className="m-match-team"><Crest team={{ name: next.awayName, logo: teamLogoUrl(next.awayId) }} size={44} /><b>{String(next.awayId) === String(id) ? name : next.awayName}</b></div>
                  </div>
                </Link>
              </section>
            )}

            {/* recent results */}
            {lasts.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.recentResults')} icon={SoccerBall} />
                <div className="m-card" style={{ padding: 16 }}>
                  <div className="m-form">
                    {lasts.map((m, i) => {
                      const r = resultOf(m) || 'd'
                      return (
                        <Link key={m.id ?? i} to={m.id ? `/match/${m.id}` : '#'} className="m-form-item" style={{ textDecoration: 'none' }}>
                          <Crest team={{ name: m.opponent?.name, logo: teamLogoUrl(m.opponent?.id) }} size={32} />
                          <i className={`m-form-dot ${r}`} style={{ width: 28, height: 28 }}>{r === 'w' ? 'W' : r === 'l' ? 'L' : 'D'}</i>
                          <span style={{ color: r === 'w' ? 'var(--m-green-ink)' : r === 'l' ? 'var(--m-danger)' : 'var(--m-ink-2)' }}>{resLabel[r]}</span>
                          <span className="m-cap m-num" style={{ color: 'var(--m-ink-3)' }}>{m.scoreStr}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* standing */}
            {latest?.position ? (
              <section className="m-section">
                <SectionHead title={t('mobile.tablePosition')} icon={ITrend} />
                <div className="m-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                        <span className="m-num" style={{ fontSize: 52, fontWeight: 800, lineHeight: 1 }}>{latest.position}</span>
                        {delta ? <span className="m-num" style={{ fontSize: 14, fontWeight: 800, color: delta > 0 ? 'var(--m-green-ink)' : 'var(--m-danger)' }}>{delta > 0 ? '▲' : '▼'} {Math.abs(delta)}</span> : null}
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--m-ink-2)', marginTop: 4 }}><span className="m-num" style={{ fontWeight: 700, color: 'var(--m-ink)' }}>{stats.points ?? '—'}</span> {t('mobile.points')}</div>
                    </div>
                    {chart.length > 1 ? <div style={{ flex: 1, maxWidth: 190 }}><PositionChart points={chart} /></div> : null}
                  </div>
                  {(stats.wins != null || stats.draws != null || stats.loss != null) && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--m-line)', textAlign: 'center' }}>
                      {[['w', stats.wins], ['d', stats.draws], ['l', stats.loss]].map(([k, v]) => (
                        <div key={k}><div className="m-num" style={{ fontSize: 20, fontWeight: 800, color: k === 'w' ? 'var(--m-green-ink)' : k === 'l' ? 'var(--m-danger)' : 'var(--m-ink)' }}>{v ?? 0}</div><div className="m-cap" style={{ color: 'var(--m-ink-2)' }}>{resLabel[k]}</div></div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            {/* key players */}
            {players.length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.keyPlayers')} icon={IUsers} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {players.map((p) => (
                    <Link key={p.id} to={`/player/${p.id}`} className="m-press" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'inherit', minHeight: 44 }}>
                      <span style={{ width: 64, height: 64, borderRadius: 999, overflow: 'hidden', background: '#e9ecea', border: '2px solid #fff', boxShadow: '0 0 0 2px var(--m-green-soft)' }}>
                        <img src={playerImageUrl(p.id)} alt="" width={64} height={64} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                      </span>
                      <span className="m-cap" style={{ textAlign: 'center', fontWeight: 600, lineHeight: 1.4, color: 'var(--m-ink)' }}>{p.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* trophies */}
            {(team?.history?.trophyList || []).length > 0 && (
              <section className="m-section">
                <SectionHead title={t('mobile.honours')} icon={ITrophy} />
                <div className="m-card" style={{ overflow: 'hidden' }}>
                  {(team.history.trophyList || []).slice(0, 6).map((tr, i) => (
                    <div key={i} className="m-league-row" style={{ cursor: 'default', minHeight: 52 }}>
                      <ITrophy size={20} style={{ color: 'var(--m-warn)' }} />
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{tr?.leagueName || tr?.name || tr?.tournament || ''}</span>
                      <span className="m-small m-num" style={{ color: 'var(--m-ink-2)' }}>{Array.isArray(tr?.seasonsWon) ? tr.seasonsWon.length : tr?.count ?? ''}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!next && !lasts.length && !latest && !players.length && (
              <div className="m-card"><Empty icon={SoccerBall} title={t('detailx.noData')} /></div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
