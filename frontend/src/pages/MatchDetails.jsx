import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { FiChevronLeft } from 'react-icons/fi'
import { api } from '@/services/api'
import { mapMatchDetail } from '@/services/matchDetailMapper'
import Scoreboard from '@/components/match/Scoreboard'
import MatchTabs from '@/components/match/MatchTabs'
import StatBar from '@/components/match/StatBar'
import MomentumChart from '@/components/match/MomentumChart'
import Timeline from '@/components/match/Timeline'
import Lineups from '@/components/match/Lineups'
import PlayerRatings from '@/components/match/PlayerRatings'
import PredictionWidget from '@/components/match/PredictionWidget'
import GlassCard from '@/components/ui/GlassCard'

export default function MatchDetails() {
  const { id } = useParams()
  const [tab, setTab] = useState('Overview')
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    setDetail(null)
    setError(false)
    setTab('Overview')

    api
      .getMatchDetail(id)
      .then((res) => {
        if (!alive) return
        const mapped = mapMatchDetail(res)
        if (!mapped) setError(true)
        else setDetail(mapped)
      })
      .catch(() => {
        if (alive) setError(true)
      })

    return () => {
      alive = false
    }
  }, [id])

  if (error) {
    return (
      <div className="py-20 text-center text-sm text-[var(--color-muted)]">
        Could not load this match's details.
      </div>
    )
  }

  if (!detail) return <div className="py-20 text-center">Loading...</div>

  const header = detail?.header ?? { home: {}, away: {}, status: {}, general: {} }
  const general = detail?.general ?? {}
  const stats = detail?.stats ?? []
  const events = detail?.events ?? []
  const lineups = detail?.lineups ?? null
  const playerRatings = detail?.playerRatings ?? null
  const momentum = detail?.momentum ?? null
  const prediction = detail?.prediction ?? null

  const homeShort = header?.home?.short ?? header?.home?.name ?? 'Home'
  const awayShort = header?.away?.short ?? header?.away?.name ?? 'Away'

  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-white)] mb-4 transition-colors">
        <FiChevronLeft className="w-4 h-4" /> Back
      </Link>

      <Scoreboard detail={detail} />
      <MatchTabs active={tab} onChange={setTab} />

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {tab === 'Overview' && (
            <div className="space-y-4">
              {momentum && momentum.length > 0 && (
                <GlassCard tilt={false} className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Momentum</h3>
                  <MomentumChart data={momentum} homeShort={homeShort} awayShort={awayShort} />
                </GlassCard>
              )}

              {prediction && (
                <GlassCard tilt={false} className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Match Prediction</h3>
                  <PredictionWidget prediction={prediction} homeShort={homeShort} awayShort={awayShort} />
                </GlassCard>
              )}

              <GlassCard tilt={false} className="p-5">
                <h3 className="text-sm font-semibold mb-4">Key Stats</h3>
                {stats.length > 0 ? (
                  stats.slice(0, 5).map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
                ) : (
                  <p className="text-sm text-[var(--color-muted)] text-center py-6">
                    No stats available for this match.
                  </p>
                )}
              </GlassCard>

              {playerRatings && (
                <GlassCard tilt={false} className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Player Ratings</h3>
                  <PlayerRatings
                    ratings={playerRatings}
                    homeName={header?.home?.name ?? 'Home'}
                    awayName={header?.away?.name ?? 'Away'}
                  />
                </GlassCard>
              )}
            </div>
          )}

          {tab === 'Stats' && (
            <GlassCard tilt={false} className="p-5">
              {stats.length ? (
                stats.map((s, i) => <StatBar key={s?.key ?? i} stat={s} />)
              ) : (
                <p className="text-sm text-[var(--color-muted)] text-center py-6">No stats available for this match.</p>
              )}
            </GlassCard>
          )}

          {tab === 'Lineups' && (
            <GlassCard tilt={false} className="p-5">
              {lineups ? (
                <Lineups
                  lineups={lineups}
                  ratings={playerRatings}
                  homeName={header?.home?.name ?? 'Home'}
                  awayName={header?.away?.name ?? 'Away'}
                />
              ) : (
                <p className="text-sm text-[var(--color-muted)] text-center py-6">Lineups aren't available yet.</p>
              )}
            </GlassCard>
          )}

          {tab === 'Timeline' && (
            <GlassCard tilt={false} className="p-5">
              {events.length ? (
                <Timeline events={events} homeName={header?.home?.name ?? 'Home'} />
              ) : (
                <p className="text-sm text-[var(--color-muted)] text-center py-6">No events yet.</p>
              )}
            </GlassCard>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 text-center text-[11px] font-mono text-[var(--color-muted-dim)]">
        {general?.round ?? ''}{general?.round && general?.matchId != null ? ' · ' : ''}Match #{general?.matchId ?? '—'}
      </div>
    </div>
  )
}
