import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import useDateMatches from '@/hooks/useDateMatches'
import { toLocalISODate } from '@/utils/dateGroups'
import { isMatchLive } from '@/utils/formatters'
import { friendlyMessage } from '@/utils/friendlyError'
import { ICalendar, IChevron, ISearch } from '../icons'
import { Empty, FixtureRow, IconBtn, MHeader, Skel } from '../ui'
import { leagueLogo } from '../hooks'
import { dateRange, dayChip } from '../util'
import { LeagueLogo } from './MLeagues'

export default function MMatches() {
  const { t, language } = useLanguage()
  const { followedTeamIds } = useAuth()
  const today = useMemo(() => toLocalISODate(new Date()), [])
  const days = useMemo(() => dateRange(3, 10), [])
  const { selectedDate, selectDate, matches, isLoading, error, retry } = useDateMatches(today)
  const [filter, setFilter] = useState('all')
  const [collapsed, setCollapsed] = useState(() => new Set())
  const selRef = useRef(null)

  useEffect(() => { selRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' }) }, [])
  useEffect(() => { setCollapsed(new Set()) }, [selectedDate])

  const isFav = (m) => followedTeamIds.has(Number(m.home?.id)) || followedTeamIds.has(Number(m.away?.id))
  const liveCount = matches.filter(isMatchLive).length
  const filtered = matches.filter((m) => (filter === 'live' ? isMatchLive(m) : filter === 'mine' ? isFav(m) : true))

  const groups = useMemo(() => {
    const map = new Map()
    filtered.forEach((m) => {
      const name = m.leagueName?.trim() || t('common.otherMatches')
      const key = m.leagueId != null ? `l-${m.leagueId}` : `n-${name}`
      if (!map.has(key)) map.set(key, { key, id: m.leagueId, name, matches: [] })
      map.get(key).matches.push(m)
    })
    // Leagues containing a favourite team first, then leagues with live games.
    return [...map.values()].sort((a, b) => {
      const s = (g) => (g.matches.some(isFav) ? 2 : 0) + (g.matches.some(isMatchLive) ? 1 : 0)
      return s(b) - s(a)
    })
  }, [filtered, followedTeamIds, t]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (k) => setCollapsed((c) => { const n = new Set(c); n.has(k) ? n.delete(k) : n.add(k); return n })

  return (
    <div className="m-page">
      <div className="m-hero-dark">
        <MHeader title={t('mobile.nav.matches')} actions={<IconBtn to="/search" label={t('common.search')}><ISearch size={21} /></IconBtn>} leading={selectedDate !== today ? (
          <button type="button" className="m-live" style={{ border: 0, height: 32, margin: '6px 0', cursor: 'pointer', fontFamily: 'inherit' }} onClick={() => selectDate(today)}>{t('common.today')}</button>
        ) : null} />
        <div className="m-date-strip" role="tablist" aria-label={t('mobile.pickDay')}>
          {days.map((d) => {
            const c = dayChip(d, language)
            return (
              <button key={d} type="button" className="m-date" aria-pressed={d === selectedDate} ref={d === selectedDate ? selRef : null} onClick={() => selectDate(d)}>
                <span>{d === today ? t('common.today') : c.wd}</span>
                <b>{c.dn}</b>
              </button>
            )
          })}
        </div>
      </div>

      <div className="m-sheet" style={{ marginTop: -8, paddingTop: 16 }}>
        <div className="m-chips" role="group" aria-label={t('mobile.filter')}>
          {[['all', t('mobile.all')], ['live', `${t('mobile.liveShort')}${liveCount ? ` (${liveCount})` : ''}`], ['mine', t('mobile.nav.myTeams')]].map(([k, label]) => (
            <button key={k} type="button" className="m-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>

        <div style={{ marginTop: 16 }}>
          {isLoading ? (
            <div style={{ display: 'grid', gap: 8 }}>{[0, 1, 2, 3].map((i) => <Skel key={i} h={64} />)}</div>
          ) : error ? (
            <div className="m-card"><Empty icon={ICalendar} title={t('pages.matchesFailed')} text={friendlyMessage(error)}>
              <button type="button" className="m-btn" onClick={retry}>{t('mobile.retry')}</button>
            </Empty></div>
          ) : groups.length ? (
            <div style={{ display: 'grid', gap: 20 }}>
              {groups.map((g) => {
                const shut = collapsed.has(g.key)
                return (
                  <section key={g.key}>
                    <button type="button" onClick={() => toggle(g.key)} aria-expanded={!shut}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 44, background: 'none', border: 0, padding: '0 0 8px', fontFamily: 'inherit', cursor: 'pointer', color: 'var(--m-ink)', textAlign: 'start' }}>
                      <LeagueLogo name={g.name} src={leagueLogo(g.id)} size={28} />
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>{g.name}</span>
                      <span className="m-cap" style={{ color: 'var(--m-ink-3)' }}>{g.matches.length}</span>
                      <IChevron size={18} style={{ transform: `rotate(${shut ? 0 : -90}deg)`, transition: 'transform .2s', color: 'var(--m-ink-3)' }} />
                    </button>
                    {!shut && <div style={{ display: 'grid', gap: 8 }}>{g.matches.map((m) => <FixtureRow key={m.id} match={m} fav={isFav(m)} />)}</div>}
                  </section>
                )
              })}
            </div>
          ) : (
            <div className="m-card"><Empty icon={ICalendar} title={t('pages.matchesNone')} text={filter === 'all' ? t('pages.matchesNoneHint') : t('mobile.noneFilter')} /></div>
          )}
        </div>
      </div>
    </div>
  )
}
