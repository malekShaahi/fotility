import { useEffect, useRef, useState, useCallback } from 'react'

const CELEBRATION_DURATION = 3500

/**
 * Detects new goals during live polling and manages a celebration queue.
 *
 * GUARANTEES — never triggers when:
 *   • Component just mounted (first render / page load / navigation)
 *   • Previous scores are null (match hasn't started yet)
 *   • Match is not live (finished / cancelled / not started)
 *   • Total goals did not increase (prevTotal >= currentTotal)
 *
 * Returns:
 *   activeGoal     — the goal currently being celebrated, or null
 *   highlightSide  — 'home' | 'away' | null  (team-column glow, ~2 s)
 *   scorePulseSide — 'home' | 'away' | null  (score digit flash, ~0.6 s)
 *   goalColor      — CSS color string for the current celebration
 */
export function useGoalCelebration(detail) {
  const prevRef = useRef({ homeScore: null, awayScore: null, ready: false })
  const queueRef = useRef([])
  const isAnimatingRef = useRef(false)
  const timerRef = useRef(null)
  const liveRef = useRef(false)
  const matchIdRef = useRef(null)

  const [activeGoal, setActiveGoal] = useState(null)
  const [highlightSide, setHighlightSide] = useState(null)
  const [scorePulseSide, setScorePulseSide] = useState(null)

  /* ── Queue processor ── */
  const processQueue = useCallback(() => {
    if (isAnimatingRef.current) return

    // Don't start new celebrations if the match is no longer live
    if (!liveRef.current) {
      queueRef.current.length = 0
      isAnimatingRef.current = false
      setActiveGoal(null)
      return
    }

    const next = queueRef.current.shift()
    if (!next) return

    isAnimatingRef.current = true
    setActiveGoal(next)
    setHighlightSide(next.side)
    setScorePulseSide(next.side)

    // Team-column glow fades after 2 s
    const glowTimer = setTimeout(() => setHighlightSide(null), 2000)

    // Score-digit color flash fades after 0.6 s
    const pulseTimer = setTimeout(() => setScorePulseSide(null), 600)

    // Celebration banner ends after full duration → process next
    timerRef.current = setTimeout(() => {
      clearTimeout(glowTimer)
      clearTimeout(pulseTimer)
      isAnimatingRef.current = false
      setActiveGoal(null)
      setScorePulseSide(null)
      // Drain the rest of the queue if the match is still live
      if (liveRef.current && queueRef.current.length > 0) {
        processQueue()
      }
    }, CELEBRATION_DURATION)
  }, [])

  /* ── Goal detection (runs AFTER every render caused by detail change) ── */
  useEffect(() => {
    const prev = prevRef.current
    const header = detail?.header
    if (!header) return

    // ── Navigating to a different match: reset baseline, never trigger ──
    const matchId = detail?.general?.matchId ?? detail?.id ?? null
    if (matchIdRef.current !== matchId) {
      matchIdRef.current = matchId
      prevRef.current = { homeScore: header.home?.score ?? null, awayScore: header.away?.score ?? null, ready: true }
      queueRef.current.length = 0
      isAnimatingRef.current = false
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
      setActiveGoal(null)
      setHighlightSide(null)
      setScorePulseSide(null)
      return
    }

    const started = !!header.status?.started
    const finished = !!header.status?.finished
    const cancelled = !!header.status?.cancelled
    const homeScore = header.home?.score
    const awayScore = header.away?.score

    // Track live state for the queue processor
    liveRef.current = !!(started && !finished && !cancelled)

    // ── First render: set baseline, NEVER trigger ──
    if (!prev.ready) {
      prevRef.current = { homeScore, awayScore, ready: true }
      return
    }

    // ── Non-live state: update baseline, don't trigger ──
    if (!started || finished || cancelled) {
      prevRef.current = { ...prev, homeScore, awayScore }
      return
    }

    // ── Both previous scores must be non-null before we start comparing ──
    if (prev.homeScore == null || prev.awayScore == null) {
      prevRef.current = { ...prev, homeScore, awayScore }
      return
    }

    // ── Detect new goals ──
    const newGoals = []

    if (homeScore != null && homeScore > prev.homeScore) {
      const scorers = header.home?.goalScorers || []
      const latest = scorers.length > 0 ? scorers[scorers.length - 1] : null
      newGoals.push({
        side: 'home',
        teamName: header.home?.name || 'Home',
        scorerName: latest?.player || null,
        minute: latest?.minute || null,
      })
    }

    if (awayScore != null && awayScore > prev.awayScore) {
      const scorers = header.away?.goalScorers || []
      const latest = scorers.length > 0 ? scorers[scorers.length - 1] : null
      newGoals.push({
        side: 'away',
        teamName: header.away?.name || 'Away',
        scorerName: latest?.player || null,
        minute: latest?.minute || null,
      })
    }

    // Always update baseline
    prevRef.current = { ...prev, homeScore, awayScore }

    if (newGoals.length > 0) {
      queueRef.current.push(...newGoals)
      processQueue()
    }
  }, [detail, processQueue])

  /* ── Cleanup ── */
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const goalColor = activeGoal?.side === 'away'
    ? 'var(--color-electric)'
    : 'var(--color-emerald)'

  return { activeGoal, highlightSide, scorePulseSide, goalColor }
}