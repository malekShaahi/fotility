import { useEffect, useState, useRef } from 'react'
import { api } from '@/services/api'
import { mapMatch, mapLeague } from '@/services/mappers'
import { toLocalISODate, sortMatchesByPriority } from '@/utils/dateGroups'
import HeroBanner from '@/components/sections/HeroBanner'
import FeaturedLeagues from '@/components/sections/FeaturedLeagues'
import TodaysMatches from '@/components/sections/TodaysMatches'
import NewsSection from '@/components/sections/NewsSection'

export default function Home() {
  const [heroMatches, setHeroMatches] = useState([])
  const [otherMatches, setOtherMatches] = useState([])
  const [leagues, setLeagues] = useState([])
  const [sectionLabel, setSectionLabel] = useState('Today')
  const [loading, setLoading] = useState(true)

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

        const liveMatches = (live?.liveMatches || []).map(mapMatch).filter(Boolean)
        const todayMatches = (today?.matchData || []).map(mapMatch).filter(Boolean)

        // Dedupe: live endpoint may overlap with today endpoint
        const liveIds = new Set(liveMatches.map((m) => m.id))
        const todayOnly = todayMatches.filter((m) => !liveIds.has(m.id))

        if (liveMatches.length > 0) {
          // Rule 1: LIVE matches only
          setHeroMatches(liveMatches)
          setOtherMatches([])
          setSectionLabel('Live')
        } else if (todayMatches.length > 0) {
          // Rule 2: Today's matches
          const sorted = sortMatchesByPriority(todayMatches)
          setHeroMatches(sorted)
          setOtherMatches([])
          setSectionLabel('Today')
        } else {
          // Rule 3: Upcoming matches
          const upcoming = []
          for (let offset = 1; offset <= 7; offset++) {
            const d = new Date()
            d.setDate(d.getDate() + offset)
            const iso = toLocalISODate(d)
            try {
              const res = await api.getMatchesByDate(iso)
              const mapped = (res?.matchData || []).map(mapMatch).filter(Boolean)
              upcoming.push(...mapped)
            } catch { /* skip */ }
            if (upcoming.length > 0 && offset >= 3) break
          }
          const sorted = upcoming.sort((a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0))
          setHeroMatches(sorted)
          setOtherMatches([])
          setSectionLabel('Upcoming')
        }

        setLeagues((lg?.leagueData || []).map(mapLeague).filter(Boolean))
      } catch {
        if (alive) {
          setHeroMatches([])
          setOtherMatches([])
          setLeagues([])
        }
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => { alive = false }
  }, [])

  return (
    <div>
      <HeroBanner matches={heroMatches} loading={loading} />
      <FeaturedLeagues leagues={leagues} />
      <TodaysMatches title={sectionLabel} matches={heroMatches} />
      <NewsSection news={[]} />
    </div>
  )
}