import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { SoccerBall } from '../icons'
import { Empty, LiveCard, MHeader, Skel } from '../ui'
import { useLiveMatches } from '../hooks'

export default function MLive() {
  const { t } = useLanguage()
  const { followedTeamIds } = useAuth()
  const { matches, loading } = useLiveMatches()
  const isFav = (m) => followedTeamIds.has(Number(m.home?.id)) || followedTeamIds.has(Number(m.away?.id))
  const list = useMemo(() => [...matches].sort((a, b) => Number(isFav(b)) - Number(isFav(a))), [matches, followedTeamIds]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="m-page">
      <div className="m-hero-dark" style={{ paddingBottom: 28 }}>
        <MHeader back fallback="/" title={t('mobile.liveGames')} />
        <p style={{ margin: '4px 16px 0', fontSize: 13, color: 'rgba(255,255,255,.65)', textAlign: 'center' }}>
          {list.length ? t('pages.liveCount', { count: list.length }) : t('pages.liveNone')}
        </p>
      </div>
      <div className="m-sheet">
        {loading ? (
          <div style={{ display: 'grid', gap: 12 }}><Skel h={132} r={20} /><Skel h={132} r={20} /><Skel h={132} r={20} /></div>
        ) : list.length ? (
          <div style={{ display: 'grid', gap: 12 }}>{list.map((m) => <LiveCard key={m.id} match={m} fav={isFav(m)} />)}</div>
        ) : (
          <div className="m-card">
            <Empty icon={SoccerBall} title={t('mobile.noLive')} text={t('pages.liveNoneHint')}>
              <Link to="/matches" className="m-btn">{t('pages.seeTodaysMatches')}</Link>
            </Empty>
          </div>
        )}
      </div>
    </div>
  )
}
