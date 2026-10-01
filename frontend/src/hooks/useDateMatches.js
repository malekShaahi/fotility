import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch } from '@/services/mappers'

/**
 * Loads one calendar day's matches at a time. Successful dates are retained
 * for the lifetime of the page; changing dates cancels the previous request.
 *
 * `selectDate` flips `isLoading` to true synchronously (when the target date
 * is not yet cached) so that the very first render after a date change shows
 * skeletons instead of briefly flashing the previous date's match cards.
 */
export default function useDateMatches(initialDate) {
  const cacheRef = useRef(new Map())
  const requestRef = useRef(0)
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const [matches, setMatches] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const selectDate = useCallback((date) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    setSelectedDate((current) => {
      if (current === date) return current
      // Cache hit → matches will be filled by the effect; no skeleton needed.
      // Cache miss → go straight to loading so the previous date's cards
      // never get a chance to render for the new date.
      if (cacheRef.current.has(date)) {
        setMatches(cacheRef.current.get(date))
        setError(null)
        setIsLoading(false)
      } else {
        setMatches([])
        setError(null)
        setIsLoading(true)
      }
      return date
    })
  }, [])

  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    // Advance the token even for a cache hit, so a just-aborted request can
    // never overwrite the cached date if its promise settles late.
    const requestId = ++requestRef.current
    const cached = cacheRef.current.get(selectedDate)
    if (cached !== undefined) {
      setMatches(cached)
      setIsLoading(false)
      setError(null)
      return undefined
    }

    const controller = new AbortController()
    setMatches([])
    setError(null)
    setIsLoading(true)

    api.getMatchesByDate(selectedDate, controller.signal)
      .then((response) => {
        if (requestId !== requestRef.current) return
        const mapped = (response?.matchData || []).map(mapMatch).filter(Boolean)
        cacheRef.current.set(selectedDate, mapped)
        setMatches(mapped)
      })
      .catch((requestError) => {
        if (requestError?.name === 'AbortError' || requestId !== requestRef.current) return
        // Some upstream date endpoints use 404/422 (or a no-data message) for an empty fixture list.
        const message = String(requestError?.message || '').toLowerCase()
        const noMatches = [404, 422].includes(requestError?.status) && /match|fixture|not found|no data|empty|find what you|دنبالش/.test(message)
        if (noMatches) { cacheRef.current.set(selectedDate, []); setMatches([]); setError(null); return }
        setMatches([])
        setError(requestError)
      })
      .finally(() => {
        if (requestId === requestRef.current) setIsLoading(false)
      })

    return () => controller.abort()
  }, [selectedDate, reloadKey])

  return { selectedDate, selectDate, matches, isLoading, error, retry }
}
