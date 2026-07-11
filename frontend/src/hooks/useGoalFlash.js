import { useEffect, useState } from 'react'
import { usePrevious } from './usePrevious'

/**
 * Watches home/away scores of a live match and returns which side just scored
 * ('home' | 'away' | null) for a short window, so the UI can play a celebration.
 */
export function useGoalFlash(homeScore, awayScore, isLive) {
  const prevHome = usePrevious(homeScore)
  const prevAway = usePrevious(awayScore)
  const [scorer, setScorer] = useState(null)

  useEffect(() => {
    if (!isLive) return
    if (prevHome == null || homeScore == null) return
    if (homeScore > prevHome) {
      setScorer('home')
      const t = setTimeout(() => setScorer(null), 1400)
      return () => clearTimeout(t)
    }
  }, [homeScore, isLive]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isLive) return
    if (prevAway == null || awayScore == null) return
    if (awayScore > prevAway) {
      setScorer('away')
      const t = setTimeout(() => setScorer(null), 1400)
      return () => clearTimeout(t)
    }
  }, [awayScore, isLive]) // eslint-disable-line react-hooks/exhaustive-deps

  return scorer
}
