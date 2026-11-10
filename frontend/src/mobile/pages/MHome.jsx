import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { isMatchLive } from '@/utils/formatters'
import { FLogo, IBolt, ICalendar, IPlus, ISearch, IStarFill, IUser, SoccerBall } from '../icons'
import { Crest, Empty, FixtureRow, IconBtn, LiveCard, SectionHead, Skel, statusLabel } from '../ui'
import { useFollowedTeams, useHeroUpcoming, useLiveMatches, useUpcomingDay } from '../hooks'
import HeroSlider from '../HeroSlider'
import { fmtDay } from '../util'

export default function MHome() {
  const { t, language, setLanguage } = useLanguage()
  const { loggedIn, followedTeamIds } = useAuth()
  const teams = useFollowedTeams()
  const live = useLiveMatches()
  const day = useUpcomingDay()
  const next = useHeroUpcoming()

  const isFav = (m) => followedTeamIds.has(Number(m.home?.id)) || followedTeamIds.has(Number(m.away?.id))
  // Favourite teams' matches always float to the top.
  const sortFav = (list) => [...list].sort((a, b) => Number(isFav(b)) - Number(isFav(a)))

  const liveList = useMemo(() => sortFav(live.matches), [live.matches, followedTeamIds]) // eslint-disable-line react-hooks/exhaustive-deps
  const upcoming = useMemo(
    () => sortFav(day.matches.filter((m) => m.status === 'UPCOMING')).slice(0, 6),
    [day.matches, followedTeamIds], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // "Key events": live goals/red cards first, then the latest finished results.
  const events = useMemo(() => {
    const rows = []
    live.matches.forEach((m) => {
      const goals = (m.home?.score ?? 0) + (m.away?.score ?? 0)
      const reds = (m.home?.redCards ?? 0) + (m.away?.redCards ?? 0)
      if (goals > 0 || reds > 0) rows.push({ m, kind: reds > 0 && goals === 0 ? 'red' : 'goal', live: true })
    })
    day.matches.filter((m) => m.status === 'FT' && !rows.some((r) => r.m.id === m.id)).slice(0, 3)
      .forEach((m) => rows.push({ m, kind: 'ft', live: false }))
    return sortFav(rows.map((r) => r.m)).map((m) => rows.find((r) => r.m.id === m.id)).slice(0, 4)
  }, [live.matches, day.matches, followedTeamIds]) // eslint-disable-line react-hooks/exhaustive-deps

  // Big header: live matches win; otherwise the not-started ones (favourites first, then by kick-off).
  const heroList = useMemo(() => {
    if (liveList.length) return liveList.slice(0, 8)
    return [...next.matches].sort((a, b) => Number(isFav(b)) - Number(isFav(a))).slice(0, 8)
  }, [liveList, next.matches, followedTeamIds]) // eslint-disable-line react-hooks/exhaustive-deps
  const heroLoading = live.loading || (!liveList.length && next.loading)

  const showDate = day.offset > 0

  return (
    <div className="m-page">
      <div className="m-hero-dark has-photo" style={{ paddingBottom: 56 }}>
        <header className="m-header" style={{ background: 'transparent' }}>
          <div className="m-header-row">
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', textDecoration: 'none', minHeight: 44 }} aria-label={t('topbar.home')}>
              <FLogo size={26} />
              <span style={{ fontSize: 22, fontWeight: 800 }}>{t('mobile.brand')}</span>
            </Link>
            <div style={{ display: 'flex', gap: 4 }}>
              <IconBtn to="/search" label={t('common.search')} filled><ISearch size={21} /></IconBtn>
              <IconBtn onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')} label={t('languageSwitcher.label')} filled>
                <span style={{ fontSize: 12, fontWeight: 800 }}>{language === 'fa' ? 'EN' : 'فا'}</span>
              </IconBtn>
              <IconBtn to={loggedIn ? '/profile' : '/login'} label={t('common.profile')} filled><IUser size={21} /></IconBtn>
            </div>
          </div>
        </header>
        <HeroSlider matches={heroList} loading={heroLoading} isFav={isFav} />
      </div>

      <div className="m-sheet">
        {/* 1 — favourite teams */}
        <section className="m-section" aria-label={t('mobile.myTeams')}>
          <SectionHead title={t('mobile.myTeams')} action={teams.length ? t('mobile.edit') : null} to="/my-teams" />
          <div className="m-rail">
            {teams.map((tm) => (
              <Link key={tm.id} to={`/team/${tm.id}`} className="m-team-chip m-press" style={{ textDecoration: 'none' }}>
                <i className="fav" />
                <Crest team={{ name: tm.name, logo: tm.logo }} size={40} />
                <span className="n">{tm.name}</span>
              </Link>
            ))}
            <Link to={loggedIn ? '/search' : '/login'} className="m-team-chip add m-press" style={{ textDecoration: 'none' }}>
              <span style={{ width: 40, height: 40, borderRadius: 999, background: '#fff', border: '1px solid var(--m-line)', display: 'grid', placeItems: 'center', color: 'var(--m-green-ink)' }}><IPlus size={20} /></span>
              <span className="n">{t('mobile.add')}</span>
            </Link>
          </div>
        </section>

        {/* 2 — live */}
        <section className="m-section" aria-label={t('mobile.liveGames')}>
          <SectionHead title={<>{t('mobile.liveGames')}{liveList.length ? <i style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--m-green)', display: 'inline-block', animation: 'm-pulse 1.4s infinite' }} /> : null}</>} action={liveList.length > 3 ? t('mobile.seeAll') : null} to="/live" />
          {live.loading ? (
            <div style={{ display: 'grid', gap: 12 }}><Skel h={132} r={20} /><Skel h={132} r={20} /></div>
          ) : liveList.length ? (
            <div style={{ display: 'grid', gap: 12 }}>
              {liveList.slice(0, 3).map((m) => <LiveCard key={m.id} match={m} fav={isFav(m)} />)}
            </div>
          ) : (
            <div className="m-card" style={{ padding: 4 }}>
              <Empty icon={SoccerBall} title={t('mobile.noLive')} text={t('mobile.noLiveHint')} />
            </div>
          )}
        </section>

        {/* 3 — upcoming */}
        <section className="m-section" aria-label={t('mobile.upcoming')}>
          <SectionHead title={t('mobile.upcoming')} action={t('mobile.seeAll')} to="/matches" />
          {day.loading ? (
            <div style={{ display: 'grid', gap: 8 }}><Skel h={64} /><Skel h={64} /></div>
          ) : day.error ? (
            <div className="m-card"><Empty icon={ICalendar} title={t('home.loadFailedTitle')} text={t('errors.network')}>
              <button type="button" className="m-btn" onClick={day.retry}>{t('mobile.retry')}</button>
            </Empty></div>
          ) : upcoming.length ? (
            <>
              {showDate ? <p className="m-small" style={{ color: 'var(--m-ink-2)', margin: '0 0 8px' }}>{fmtDay(upcoming[0].kickoff, language)}</p> : null}
              <div style={{ display: 'grid', gap: 8 }}>
                {upcoming.map((m) => <FixtureRow key={m.id} match={m} fav={isFav(m)} />)}
              </div>
            </>
          ) : (
            <div className="m-card"><Empty icon={ICalendar} title={t('pages.matchesNone')} text={t('pages.matchesNoneHint')} /></div>
          )}
        </section>

        {/* 4 — key events */}
        {events.length > 0 && (
          <section className="m-section" aria-label={t('mobile.keyEvents')}>
            <SectionHead title={t('mobile.keyEvents')} icon={IBolt} />
            <div className="m-ticker">
              {events.map(({ m, kind, live: isLive }) => (
                <Link key={m.id} to={`/match/${m.id}`} className="m-ticker-row m-press" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <span className="m-ticker-min">{isLive ? statusLabel(m, t) : t('statusx.FT')}</span>
                  <span style={{ fontSize: 16 }} aria-hidden="true">{kind === 'red' ? '🟥' : kind === 'goal' ? '⚽' : '🏁'}</span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{getLocalizedName(m.home, language)}</span>
                    <span className="m-score-pair" style={{ fontWeight: 800, display: 'inline-flex', gap: 4 }}><span>{m.home?.score ?? 0}</span><span>-</span><span>{m.away?.score ?? 0}</span></span>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{getLocalizedName(m.away, language)}</span>
                  </span>
                  {isLive && isMatchLive(m) ? <i style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--m-green)', animation: 'm-pulse 1.4s infinite' }} /> : null}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
