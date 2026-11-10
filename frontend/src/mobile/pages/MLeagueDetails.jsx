import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import { mapLeague, mapLeagueTable, mapMatch } from '@/services/mappers'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import useDocumentMeta from '@/hooks/useDocumentMeta'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { isMatchLive } from '@/utils/formatters'
import { teamLogoUrl } from '@/utils/images'
import { ITrophy, IChart, ICalendar } from '../icons'
import { Crest, Empty, FixtureRow, MHeader, MTabs, SectionHead, Skel } from '../ui'
import { fmtDay } from '../util'

const KNOCKOUT = ['1/16', '1/8', '1/4', '1/2', 'bronze', 'final']

function dayGroups(list, language, desc = false) {
  const map = new Map()
  list.forEach((m) => {
    if (!m.kickoff) return
    const d = new Date(m.kickoff)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    if (!map.has(key)) map.set(key, { key, ts: d.getTime(), label: fmtDay(m.kickoff, language), items: [] })
    map.get(key).items.push(m)
  })
  const out = [...map.values()].sort((a, b) => (desc ? b.ts - a.ts : a.ts - b.ts))
  out.forEach((g) => g.items.sort((a, b) => (desc ? new Date(b.kickoff) - new Date(a.kickoff) : new Date(a.kickoff) - new Date(b.kickoff))))
  return out
}

function Table({ rows, followed }) {
  const { language, t } = useLanguage()
  return (
    <div className="m-card" style={{ overflow: 'hidden' }}>
      <table className="m-table">
        <thead>
          <tr>
            <th style={{ width: 36 }}>#</th>
            <th className="t">{t('mobile.colTeam')}</th>
            <th style={{ width: 48 }}>{t('mobile.colPlayed')}</th>
            <th style={{ width: 56 }}>{t('mobile.colGd')}</th>
            <th style={{ width: 60 }}>{t('mobile.colPts')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const gd = Number(r.gf ?? 0) - Number(r.ga ?? 0)
            const fav = followed.has(Number(r.teamId))
            return (
              <tr key={r.teamId ?? i} className={fav ? 'fav' : ''}>
                <td className="pos">{i + 1}</td>
                <td className="t">
                  <Link to={`/team/${r.teamId}`} className="team-cell" style={{ color: 'inherit', textDecoration: 'none', minHeight: 44 }}>
                    <Crest team={{ name: r.name, logo: r.teamId != null ? teamLogoUrl(r.teamId) : null }} size={26} />
                    <span>{getLocalizedName(r, language)}</span>
                  </Link>
                </td>
                <td>{r.played}</td>
                <td className={gd > 0 ? 'm-gd-pos' : gd < 0 ? 'm-gd-neg' : ''}><span className="m-num">{gd > 0 ? `+${gd}` : gd}</span></td>
                <td className="pts">{r.pts}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function MLeagueDetails() {
  const { id } = useParams()
  const location = useLocation()
  const { t, language } = useLanguage()
  const { followedTeamIds } = useAuth()
  const [data, setData] = useState(null)
  const [meta, setMeta] = useState(location.state?.league || null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('table')
  const [shown, setShown] = useState(20)

  useEffect(() => {
    let on = true
    setData(null); setLoading(true); setTab('table'); setShown(20)
    api.getLeagueDetail(id)
      .then((r) => { if (on) setData(r?.result ?? r?.resualt ?? r?.data ?? null) })
      .catch(() => { if (on) setData(null) })
      .finally(() => { if (on) setLoading(false) })
    if (!location.state?.league) {
      api.getLeagues().then((r) => {
        const f = (r?.leagueData || []).map(mapLeague).find((l) => String(l.id) === String(id))
        if (on && f) setMeta(f)
      }).catch(() => {})
    }
    return () => { on = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useDocumentMeta(meta?.name ? t('seo.leagueTitle', { name: meta.name }) : undefined, meta?.name ? t('seo.leagueDescription', { name: meta.name }) : undefined)

  const rawMatches = data?.matchData ?? []
  const matches = useMemo(() => rawMatches.map(mapMatch).filter(Boolean), [data]) // eslint-disable-line react-hooks/exhaustive-deps
  const tables = useMemo(() => mapLeagueTable(data?.tableData), [data])
  const season = data?.tableData?.season

  const live = matches.filter(isMatchLive)
  const upcoming = matches.filter((m) => m.status === 'UPCOMING')
  const finished = matches.filter((m) => m.status === 'FT')
  const nextWeek = [...upcoming].sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff)).slice(0, 4)

  const playoffs = useMemo(() => {
    const api2 = Array.isArray(data?.playOffsData) ? data.playOffsData.map((r) => ({
      key: r?.roundCode || r?.round || '', stage: r?.roundName || r?.round || t('round.playoff'),
      matches: (r?.matchData || []).map(mapMatch).filter(Boolean),
    })).filter((r) => r.matches.length) : []
    if (api2.length) return api2
    return KNOCKOUT.map((code) => {
      const ms = rawMatches.map((raw, i) => (raw?.round === code ? matches[i] : null)).filter(Boolean)
      return ms.length ? { key: code, stage: rawMatches.find((r) => r?.round === code)?.roundName || code, matches: ms } : null
    }).filter(Boolean)
  }, [data, matches, t]) // eslint-disable-line react-hooks/exhaustive-deps

  const tabs = [
    { key: 'table', label: t('mobile.tabTable') },
    { key: 'results', label: t('mobile.tabResults') },
    { key: 'schedule', label: t('mobile.tabSchedule') },
    ...(playoffs.length ? [{ key: 'playoffs', label: t('mobile.tabPlayoffs') }] : []),
  ]

  const title = meta?.name || `#${id}`

  const renderDays = (list, desc) => {
    const groups = dayGroups(list, language, desc)
    let budget = shown
    return (
      <>
        <div style={{ display: 'grid', gap: 20 }}>
          {groups.map((g) => {
            if (budget <= 0) return null
            const items = g.items.slice(0, budget)
            budget -= items.length
            return (
              <section key={g.key}>
                <p className="m-small" style={{ margin: '0 0 8px', color: 'var(--m-ink-2)', fontWeight: 700 }}>{g.label}</p>
                <div style={{ display: 'grid', gap: 8 }}>{items.map((m) => <FixtureRow key={m.id} match={m} />)}</div>
              </section>
            )
          })}
        </div>
        {list.length > shown && <button type="button" className="m-btn secondary" style={{ width: '100%', marginTop: 16 }} onClick={() => setShown((n) => n + 20)}>{t('mobile.showMore')}</button>}
      </>
    )
  }

  return (
    <div className="m-page">
      <div className="m-hero-dark">
        <MHeader back fallback="/leagues" title={title} actions={<span className="m-iconbtn" aria-hidden="true" style={{ color: 'var(--m-warn)' }}><ITrophy size={22} /></span>} />
        {(meta?.country || season) && (
          <p style={{ margin: '0 16px 8px', textAlign: 'center', fontSize: 12, color: 'rgba(255,255,255,.55)' }}>
            {[meta?.country, season ? `${t('team.season')} ${season}` : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        <MTabs items={tabs} value={tab} onChange={(k) => { setTab(k); setShown(20) }} label={title} />
      </div>

      <div className="m-sheet" style={{ marginTop: 0, borderRadius: 0, paddingTop: 16 }}>
        {loading ? (
          <div style={{ display: 'grid', gap: 8 }}>{Array.from({ length: 6 }).map((_, i) => <Skel key={i} h={52} />)}</div>
        ) : !data ? (
          <div className="m-card"><Empty icon={ITrophy} title={t('mobile.leagueFailed')}><Link to="/leagues" className="m-btn">{t('mobile.nav.leagues')}</Link></Empty></div>
        ) : (
          <>
            {tab === 'table' && (
              tables.length ? (
                <>
                  <div style={{ display: 'grid', gap: 20 }}>
                    {tables.map((g) => (
                      <section key={g.groupName}>
                        {tables.length > 1 && <p className="m-small" style={{ margin: '0 0 8px', fontWeight: 700, color: 'var(--m-ink-2)' }}>{g.groupName}</p>}
                        <Table rows={g.standings} followed={followedTeamIds} />
                      </section>
                    ))}
                  </div>
                  {nextWeek.length > 0 && (
                    <section className="m-section">
                      <SectionHead title={t('mobile.nextWeek')} icon={ICalendar} action={t('mobile.seeAll')} onAction={() => setTab('schedule')} />
                      <div style={{ display: 'grid', gap: 8 }}>{nextWeek.map((m) => <FixtureRow key={m.id} match={m} showDate />)}</div>
                    </section>
                  )}
                </>
              ) : <div className="m-card"><Empty icon={IChart} title={t('mobile.noTable')} /></div>
            )}
            {tab === 'results' && (finished.length ? renderDays(finished, true) : <div className="m-card"><Empty icon={ICalendar} title={t('mobile.noResults')} /></div>)}
            {tab === 'schedule' && (live.length + upcoming.length ? (
              <>
                {live.length > 0 && <div style={{ display: 'grid', gap: 8, marginBottom: 20 }}>{live.map((m) => <FixtureRow key={m.id} match={m} />)}</div>}
                {renderDays(upcoming, false)}
              </>
            ) : <div className="m-card"><Empty icon={ICalendar} title={t('mobile.noSchedule')} /></div>)}
            {tab === 'playoffs' && (
              <div style={{ display: 'grid', gap: 20 }}>
                {playoffs.map((r) => (
                  <section key={r.key}>
                    <p className="m-small" style={{ margin: '0 0 8px', fontWeight: 700, color: 'var(--m-ink-2)' }}>{r.stage}</p>
                    <div style={{ display: 'grid', gap: 8 }}>{r.matches.map((m) => <FixtureRow key={m.id} match={m} showDate />)}</div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
