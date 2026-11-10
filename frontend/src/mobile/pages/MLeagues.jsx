import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/services/api'
import { mapLeague } from '@/services/mappers'
import { useLanguage } from '@/context/LanguageContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { IChevron, ISearch, ITrophy, IX } from '../icons'
import { Empty, MHeader, Skel } from '../ui'
import { leagueLogo } from '../hooks'

export function LeagueLogo({ src, size = 40, name = '' }) {
  const [bad, setBad] = useState(!src)
  useEffect(() => setBad(!src), [src])
  return (
    <span className="m-league-ico" style={{ width: size, height: size, borderRadius: size * 0.3 }} aria-hidden="true">
      {bad ? <ITrophy size={size * 0.52} style={{ color: 'var(--m-ink-3)' }} /> : (
        <img src={src} alt={name} width={size * 0.72} height={size * 0.72} loading="lazy" onError={() => setBad(true)} style={{ objectFit: 'contain' }} />
      )}
    </span>
  )
}

export default function MLeagues() {
  const { t } = useLanguage()
  const [leagues, setLeagues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [key, setKey] = useState(0)

  useEffect(() => {
    let on = true
    setLoading(true); setError('')
    api.getLeagues()
      .then((r) => { if (on) setLeagues((r?.leagueData || []).map(mapLeague).filter(Boolean)) })
      .catch((e) => { if (on) setError(friendlyMessage(e, t('pages.leaguesFailed'))) })
      .finally(() => { if (on) setLoading(false) })
    return () => { on = false }
  }, [key, t])

  const needle = q.trim().toLowerCase()
  const list = useMemo(() => (needle ? leagues.filter((l) => `${l.name || ''} ${l.country || ''}`.toLowerCase().includes(needle)) : leagues), [leagues, needle])
  const featured = !needle ? leagues.slice(0, 4) : []
  const rest = !needle ? leagues.slice(4) : list

  return (
    <div className="m-page">
      <div className="m-hero-dark" style={{ paddingBottom: 36 }}>
        <MHeader title={t('mobile.nav.leagues')} />
        <div style={{ padding: '8px 16px 0' }}>
          <label className="m-searchbar" style={{ background: 'rgba(255,255,255,.08)', borderColor: 'transparent', color: 'rgba(255,255,255,.6)' }}>
            <ISearch size={20} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('pages.leaguesFilter')} aria-label={t('pages.leaguesFilter')} style={{ color: '#fff' }} />
            {q ? <button type="button" className="m-iconbtn" style={{ width: 32, height: 32 }} onClick={() => setQ('')} aria-label={t('searchx.clear')}><IX size={18} /></button> : null}
          </label>
        </div>
      </div>
      <div className="m-sheet">
        {loading ? (
          <div style={{ display: 'grid', gap: 12 }}><Skel h={96} /><Skel h={64} /><Skel h={64} /></div>
        ) : error && !leagues.length ? (
          <div className="m-card"><Empty icon={ITrophy} title={t('pages.leaguesFailed')} text={error}>
            <button type="button" className="m-btn" onClick={() => setKey((k) => k + 1)}>{t('mobile.retry')}</button>
          </Empty></div>
        ) : (
          <>
            {featured.length > 0 && (
              <section className="m-section">
                <div className="m-section-head"><h2>{t('mobile.popular')}</h2></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {featured.map((l) => (
                    <Link key={l.id} to={`/leagues/${l.id}`} state={{ league: l }} className="m-card m-press" style={{ padding: 16, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 112 }}>
                      <LeagueLogo src={leagueLogo(l.id)} name={l.name} size={44} />
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}>{l.name}</div>
                        <div className="m-cap" style={{ color: 'var(--m-ink-2)', marginTop: 2 }}>{l.country}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {rest.length > 0 ? (
              <section className="m-section">
                {!needle && <div className="m-section-head"><h2>{t('mobile.allLeagues')}</h2></div>}
                <div className="m-card" style={{ overflow: 'hidden' }}>
                  {rest.map((l) => (
                    <Link key={l.id} to={`/leagues/${l.id}`} state={{ league: l }} className="m-league-row m-press">
                      <LeagueLogo src={leagueLogo(l.id)} name={l.name} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{l.name}</span>
                        <span className="m-cap" style={{ color: 'var(--m-ink-2)' }}>{l.country}</span>
                      </span>
                      <IChevron size={18} style={{ color: 'var(--m-ink-3)' }} className="m-flip" />
                    </Link>
                  ))}
                </div>
              </section>
            ) : !featured.length ? (
              <div className="m-card"><Empty icon={ITrophy} title={needle ? t('pages.leaguesNoMatch', { query: q.trim() }) : t('pages.leaguesNone')} /></div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
