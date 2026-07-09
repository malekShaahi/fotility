import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch, mapLeague } from '@/services/mappers'
import { toLocalISODate, sortMatchesByPriority } from '@/utils/dateGroups'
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

        // Priority 1 (live) + Priority 2 (today). A match that's live today
        // is returned by both endpoints, so dedupe by matchId before
        // anything else touches the list.
        const seen = new Set()
        let result = [...(live?.liveMatches || []), ...(today?.matchData || [])].filter((m) => {
          const id = m?.matchId
          if (id == null) return true
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })

        if (!result.length) {
          // Priority 3: fall back to upcoming fixtures when nothing is
          // live or on today. toLocalISODate avoids the UTC-rollback bug
          // that could request the wrong calendar day near midnight.
          const tomorrow = new Date()
          tomorrow.setDate(tomorrow.getDate() + 1)
          const date = toLocalISODate(tomorrow)
          const next = await api.getMatchesByDate(date).catch(() => ({ matchData: [] }))
          if (alive && next?.matchData?.length) {
            result = next.matchData
            setLabel('Upcoming')
          }
        }

        if (!alive) return
        setMatches(sortMatchesByPriority(result.map(mapMatch)))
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
