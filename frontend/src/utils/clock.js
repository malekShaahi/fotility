import { useSyncExternalStore } from 'react'

/**
 * One shared ticking clock. Every countdown on the page subscribes to the same
 * timer (a list of 100 matches must not start 100 intervals), and the timer
 * only runs while at least one component is listening.
 */
function createClock(intervalMs) {
  let now = Date.now()
  let timer = null
  let stale = true // no timer running -> `now` may be old; refresh once on next read
  const listeners = new Set()
  const tick = () => { now = Date.now(); listeners.forEach((fn) => fn()) }
  return {
    subscribe(fn) {
      listeners.add(fn)
      if (!timer) { now = Date.now(); stale = false; timer = setInterval(tick, intervalMs) }
      return () => {
        listeners.delete(fn)
        if (listeners.size === 0 && timer) { clearInterval(timer); timer = null; stale = true }
      }
    },
    getSnapshot() {
      if (!timer && stale) { now = Date.now(); stale = false }
      return now
    },
  }
}

const minuteClock = createClock(30 * 1000)
const secondClock = createClock(1000)
const serverNow = () => Date.now()

/** Current time, refreshed every 30s (lists) or every second (`precise`). */
export function useNow(precise = false) {
  const clock = precise ? secondClock : minuteClock
  return useSyncExternalStore(clock.subscribe, clock.getSnapshot, serverNow)
}
