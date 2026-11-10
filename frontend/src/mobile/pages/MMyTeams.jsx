import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { teamLogoUrl } from '@/utils/images'
import { IChevron, IPlus, ISearch, IStar, IUser } from '../icons'
import { Crest, Empty, IconBtn, MHeader, SectionHead } from '../ui'
import { useFollowedPlayers, useFollowedTeams, useTeamSummaries } from '../hooks'
import { fmtDay, fmtTime } from '../util'

function resultOf(m) {
  if (!m?.finished || m.homeScore == null) return null
  const mine = m.isHome ? m.homeScore : m.awayScore
  const theirs = m.isHome ? m.awayScore : m.homeScore
  return mine > theirs ? 'w' : mine < theirs ? 'l' : 'd'
}

function TeamCard({ team, summary }) {
  const { t, language } = useLanguage()
  const next = summary?.next
  const form = (summary?.lasts || []).slice(0, 5).map(resultOf).filter(Boolean).reverse()
  const opp = next?.opponent
  return (
    <div className="m-card" style={{ overflow: 'hidden' }}>
      <Link to={`/team/${team.id}`} className="m-press" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, textDecoration: 'none', color: 'inherit', minHeight: 72 }}>
        <Crest team={{ name: team.name, logo: team.logo }} size={48} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>{team.name}</span>
          {team.sub ? <span className="m-small" style={{ color: 'var(--m-ink-2)' }}>{team.sub}</span> : null}
        </span>
        {form.length > 0 && (
          <span className="m-form" style={{ gap: 4 }} aria-label={t('mobile.recentForm')}>
            {form.map((r, i) => <i key={i} className={`m-form-dot ${r}`} style={{ width: 8, height: 8, borderRadius: 99, display: 'block' }} />)}
          </span>
        )}
        <IChevron size={18} style={{ color: 'var(--m-ink-3)' }} className="m-flip" />
      </Link>
      <div style={{ borderTop: '1px solid var(--m-line)', background: 'var(--m-light)', padding: '12px 16px', minHeight: 52, display: 'flex', alignItems: 'center', gap: 10 }}>
        {summary == null ? (
          <div className="m-skel" style={{ height: 20, flex: 1, borderRadius: 6 }} />
        ) : next ? (
          <Link to={next.id ? `/match/${next.id}` : `/team/${team.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, textDecoration: 'none', color: 'inherit' }}>
            <span className="m-cap" style={{ color: 'var(--m-green-ink)', fontWeight: 700 }}>{t('mobile.nextMatch')}</span>
            <Crest team={{ name: opp?.name, logo: teamLogoUrl(opp?.id) }} size={22} />
            <span style={{ fontSize: 13, fontWeight: 600, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{opp?.name}</span>
            <span className="m-small" style={{ color: 'var(--m-ink-2)', whiteSpace: 'nowrap' }} dir="auto">
              {fmtDay(next.date, language, { day: 'numeric', month: 'short' })} · <span className="m-num">{fmtTime(next.date, language)}</span>
            </span>
          </Link>
        ) : (
          <span className="m-small" style={{ color: 'var(--m-ink-3)' }}>{t('mobile.noNext')}</span>
        )}
      </div>
    </div>
  )
}

export default function MMyTeams() {
  const { t } = useLanguage()
  const { loggedIn, loading } = useAuth()
  const teams = useFollowedTeams()
  const players = useFollowedPlayers()
  const summaries = useTeamSummaries(teams.map((x) => x.id))

  return (
    <div className="m-page">
      <div className="m-hero-dark" style={{ paddingBottom: 36 }}>
        <MHeader title={t('mobile.nav.myTeams')} actions={<IconBtn to="/search" label={t('mobile.add')}><IPlus size={22} /></IconBtn>} />
        <p style={{ margin: '4px 16px 0', textAlign: 'center', fontSize: 13, color: 'rgba(255,255,255,.65)' }}>{t('mobile.myTeamsSub')}</p>
      </div>
      <div className="m-sheet">
        {!loggedIn && !loading ? (
          <div className="m-card">
            <Empty icon={IUser} title={t('mobile.guestTitle')} text={t('mobile.guestText')}>
              <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
                <Link to="/login" className="m-btn">{t('auth.signIn')}</Link>
                <Link to="/search" className="m-link">{t('mobile.searchTeams')}</Link>
              </div>
            </Empty>
          </div>
        ) : teams.length === 0 ? (
          <div className="m-card">
            <Empty icon={IStar} title={t('mobile.noTeamsTitle')} text={t('mobile.noTeamsText')}>
              <Link to="/search" className="m-btn"><ISearch size={18} />{t('mobile.searchTeams')}</Link>
            </Empty>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gap: 12 }}>
              {teams.map((tm) => <TeamCard key={tm.id} team={tm} summary={summaries[tm.id]?.failed ? { next: null, lasts: [] } : summaries[tm.id]} />)}
            </div>
            <Link to="/search" className="m-card m-press" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 56, marginTop: 12, borderStyle: 'dashed', color: 'var(--m-green-ink)', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              <IPlus size={20} />{t('mobile.addTeam')}
            </Link>
          </>
        )}

        {loggedIn && players.length > 0 && (
          <section className="m-section">
            <SectionHead title={t('profilex.playersTitle')} />
            <div className="m-rail">
              {players.map((p) => (
                <Link key={p.id} to={`/player/${p.id}`} className="m-press" style={{ width: 76, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'inherit' }}>
                  <span style={{ width: 64, height: 64, borderRadius: 999, overflow: 'hidden', background: '#e9ecea', border: '2px solid #fff', boxShadow: '0 0 0 2px var(--m-green-soft)' }}>
                    <img src={p.logo} alt="" width={64} height={64} loading="lazy" style={{ objectFit: 'cover', width: '100%', height: '100%' }} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                  </span>
                  <span className="m-small" style={{ width: '100%', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600 }}>{p.name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
