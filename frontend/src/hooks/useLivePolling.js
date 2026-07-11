import { useEffect, useRef, useCallback } from 'react'

/**
 * Reusable polling hook that auto-stops when the match is no longer live.
 *
 * @param {function} fetcher  — async () => data  (must NOT throw; return fallback on error)
 * @param {function|boolean} isLiveCheck — (data) => boolean  OR a plain boolean.
 *                                        When false/returns false, polling stops.
 * @param {number} intervalMs — poll interval in ms (default 15000)
 */
export function useLivePolling(fetcher, isLiveCheck, intervalMs = 15000) {
  const fetcherRef = useRef(fetcher)
  const checkRef = useRef(isLiveCheck)
  fetcherRef.current = fetcher
  checkRef.current = isLiveCheck

  useEffect(() => {
    let alive = true
    let timer = null

    async function tick() {
      if (!alive) return
      try {
        const data = await fetcherRef.current()
        if (!alive) return
        const stillLive = typeof checkRef.current === 'function'
          ? checkRef.current(data)
          : checkRef.current
        if (stillLive && alive) {
          timer = setTimeout(tick, intervalMs)
        }
      } catch {
        // On network error, keep trying if we were told to keep polling
        if (alive) timer = setTimeout(tick, intervalMs)
      }
    }

    // Initial fetch
    tick()

    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [intervalMs])
}

/**
 * Lightweight version: calls fetcher on mount, then sets interval.
 * Does NOT auto-stop based on data — the caller controls that via `enabled`.
 */
export function useInterval(fetcher, enabled = true, intervalMs = 15000) {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    if (!enabled) return
    let alive = true
    let timer = null

    async function tick() {
      if (!alive) return
      await fetcherRef.current()
      if (alive) timer = setTimeout(tick, intervalMs)
    }

    tick()
    return () => { alive = false; clearTimeout(timer) }
  }, [enabled, intervalMs])
}