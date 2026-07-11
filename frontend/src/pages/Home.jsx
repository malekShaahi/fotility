import { useEffect, useState, useRef, useCallback } from 'react'
import { api } from '@/services/api'
import { mapMatch, mapLeague } from '@/services/mappers'
import { toLocalISODate, sortMatchesByPriority } from '@/utils/dateGroups'
import HeroBanner from '@/components/sections/HeroBanner'
import FeaturedLeagues from '@/components/sections/FeaturedLeagues'
import TodaysMatches from '@/components/sections/TodaysMatches'
import NewsSection from '@/components/sections/NewsSection'

const LIVE_POLL_MS = 15000

export default function Home() {
  const [heroMatches, setHeroMatches] = useState([])
  const [otherMatches, setOtherMatches] = useState([])
  const [leagues, setLeagues] = useState([])
  const [sectionLabel, setSectionLabel] = useState('Today')
  const [loading, setLoading] = useState(true)
  const [hasLive, setHasLive] = useState(false)
  const timerRef = useRef(null)
  const aliveRef = useRef(true)
  const loadedRef = useRef(false)

  const loadMatches = useCallback(async () => {
    try {
      const [live, today] = await Promise.all([
        api.getLiveMatches().catch(() => ({ liveMatches: [] })),
        api.getMatchesToday().catch(() => ({ matchData: [] })),
      ])

      if (!aliveRef.current) return

      const liveMatches = (live?.liveMatches || []).map(mapMatch).filter(Boolean)
      const todayMatches = (today?.matchData || []).map(mapMatch).filter(Boolean)

      // Dedupe: live endpoint may overlap with today endpoint
      const liveIds = new Set(liveMatches.map((m) => m.id))
      const todayOnly = todayMatches.filter((m) => !liveIds.has(m.id))

      if (liveMatches.length > 0) {
        setHeroMatches(liveMatches)
        setOtherMatches([])
        setSectionLabel('Live')
        setHasLive(true)
      } else if (todayMatches.length > 0) {
        const sorted = sortMatchesByPriority(todayMatches)
        setHeroMatches(sorted)
        setOtherMatches([])
        setSectionLabel('Today')
        setHasLive(false)
      } else {
        // Only run upcoming logic on initial load
        setHasLive(false)
        return todayMatches
      }
      return todayMatches
    } catch {
      if (aliveRef.current) {
        setHeroMatches([])
        setOtherMatches([])
      }
      return []
    }
  }, [])

  // Initial load
  useEffect(() => {
    aliveRef.current = true
    setLoading(true)

    async function init() {
      const todayMatches = await loadMatches()

      if (!aliveRef.current) return

      // If no live or today matches, look ahead
      if (!todayMatches?.length && !loadedRef.current) {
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
        if (aliveRef.current) {
          const sorted = upcoming.sort((a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0))
          setHeroMatches(sorted)
          setSectionLabel('Upcoming')
        }
      }

      // Fetch leagues
      try {
        const lg = await api.getLeagues().catch(() => ({ leagueData: [] }))
        if (aliveRef.current) {
          setLeagues((lg?.leagueData || []).map(mapLeague).filter(Boolean))
        }
      } catch { /* skip */ }

      if (aliveRef.current) setLoading(false)
      loadedRef.current = true
    }

    init()
    return () => { aliveRef.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Poll live matches while any are live
  useEffect(() => {
    if (!hasLive || loading) return

    timerRef.current = setInterval(async () => {
      await loadMatches()
    }, LIVE_POLL_MS)

    return () => clearInterval(timerRef.current)
  }, [hasLive, loading, loadMatches])

  return (
    <div>
      <HeroBanner matches={heroMatches} loading={loading} />
      <FeaturedLeagues leagues={leagues} />
      <TodaysMatches title={sectionLabel} matches={heroMatches} />
      <NewsSection news={[]} />
    </div>
  )
}