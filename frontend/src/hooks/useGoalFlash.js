import { useEffect, useRef, useState } from 'react'

/**
 * Watches home/away scores of a live match and returns which side just scored
 * ('home' | 'away' | null) for a short window, so the UI can play a celebration.
 *
 * The `key` is the identity of the current match (e.g. its id). Whenever the key
 * changes the baseline is reset, so scores from a previous match can never be
 * mistaken for a new goal (important for carousels / match switching).
 */
export function useGoalFlash(homeScore, awayScore, isLive, key) {
  const prevRef = useRef({ key: null, home: null, away: null })
  const [scorer, setScorer] = useState(null)

  useEffect(() => {
    const prev = prevRef.current
    if (prev.key !== key) {
      prevRef.current = { key, home: homeScore, away: awayScore }
      return
    }
    prevRef.current = { ...prev, home: homeScore, away: awayScore }
    if (!isLive) return
    if (prev.home != null && homeScore != null && homeScore > prev.home) {
      setScorer('home')
      const t = setTimeout(() => setScorer(null), 1400)
      return () => clearTimeout(t)
    }
    if (prev.away != null && awayScore != null && awayScore > prev.away) {
      setScorer('away')
      const t = setTimeout(() => setScorer(null), 1400)
      return () => clearTimeout(t)
    }
  }, [homeScore, awayScore, isLive, key])

  return scorer
}
