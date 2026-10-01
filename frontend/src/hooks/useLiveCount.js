import { useEffect, useState } from 'react'
import { api } from '@/services/api'

const POLL_MS = 90000

/**
 * Number of matches that are live right now, for the little "live" dot in the
 * navigation. Uses light HTTP polling (paused while the tab is hidden) instead
 * of joining the websocket room — leaving that shared room from one screen
 * would silently unsubscribe the others.
 */
export default function useLiveCount() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let alive = true
    const load = () => {
      if (document.visibilityState === 'hidden') return
      api.getLiveMatches()
        .then((res) => { if (alive) setCount(Array.isArray(res?.liveMatches) ? res.liveMatches.length : 0) })
        .catch(() => {})
    }
    load()
    const timer = setInterval(load, POLL_MS)
    document.addEventListener('visibilitychange', load)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  return count
}
