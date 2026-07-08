import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch, mapLeague } from '@/services/mappers'
import HeroBanner from '@/components/sections/HeroBanner'
import LiveMatchesRail from '@/components/sections/LiveMatchesRail'
import FeaturedLeagues from '@/components/sections/FeaturedLeagues'
import TodaysMatches from '@/components/sections/TodaysMatches'
import AIInsights from '@/components/sections/AIInsights'
import NewsSection from '@/components/sections/NewsSection'

export default function Home() {
  const [matches, setMatches] = useState([])
  const [leagues, setLeagues] = useState([])
  const [label, setLabel] = useState('Today')

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const [live, today, lg] = await Promise.all([
          api.getLiveMatches().catch(() => ({ liveMatches: [] })),
          api.getMatchesToday().catch(() => ({ matchData: [] })),
          api.getLeagues().catch(() => ({ leagueData: [] })),
        ])

        if (!alive) return

        let result = [...(live?.liveMatches || []), ...(today?.matchData || [])]

        if (!result.length) {
          const tomorrow = new Date()
          tomorrow.setDate(tomorrow.getDate() + 1)
          const date = tomorrow.toISOString().slice(0, 10)
          const next = await api.getMatchesByDate(date).catch(() => ({ matchData: [] }))
          if (alive && next?.matchData?.length) {
            result = next.matchData
            setLabel('Upcoming')
          }
        }

        if (!alive) return
        setMatches(result.map(mapMatch))
        setLeagues((lg?.leagueData || []).map(mapLeague))
      } catch {
        if (alive) {
          setMatches([])
          setLeagues([])
        }
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  const heroMatch = matches.find((m) => m?.status === 'LIVE') || matches[0]

  return (
    <div>
      <HeroBanner match={heroMatch} />
      <LiveMatchesRail matches={matches.filter((m) => m?.status === 'LIVE')} />
      <FeaturedLeagues leagues={leagues} />
      <AIInsights match={heroMatch} />
      <TodaysMatches title={label} matches={matches} />
      <NewsSection news={[]} />
    </div>
  )
}
