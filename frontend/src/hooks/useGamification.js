import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLevelUp } from '@/context/LevelUpContext'
import { api } from '@/services/api'
import { normalizeGamification, normalizeActivityResponse } from '@/services/gamification'

/**
 * Fetch + normalize the gamification state for the Profile and Challenges pages.
 *
 * Request strategy:
 * - Fetches once when the page becomes active (and when the signed-in user
 *   changes). No polling, no per-render refetch.
 * - Two parallel requests: GET /me/challenges (authoritative status) and
 *   GET /challenges (today's mission definitions, merged by the service layer).
 * - In-flight work is aborted on unmount / user switch, which also neutralizes
 *   the duplicate effect run React StrictMode triggers in development.
 * - Level/XP is never recomputed on the frontend; the backend stays the source
 *   of truth.
 *
 * Exposes:
 *   { level, xp, nextLevelXp, progress, missions[], loading, error, refetch, reportActivity }
 */
export default function useGamification() {
  const { user, setUser } = useAuth()
  const { showLevelUp } = useLevelUp()
  const [status, setStatus] = useState(null)
  const [today, setToday] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const userId = user?.id ?? user?._id ?? ''
  const requestId = useRef(0)

  const load = useCallback(async (signal) => {
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const statusResponse = await api.getMyChallenges({ signal })
      let todayResponse = null
      try {
        todayResponse = await api.getChallenges({ signal })
      } catch {
        todayResponse = null
      }
      if (id === requestId.current) {
        setStatus(statusResponse)
        setToday(todayResponse)
      }
    } catch (requestError) {
      if (requestError?.name === 'AbortError') return
      if (id === requestId.current) {
        setStatus(null)
        setToday(null)
        setError(requestError)
      }
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [])

  const refetch = useCallback(() => load(), [load])

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return undefined
    }
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [userId, load])

  const data = useMemo(
    () => normalizeGamification({ statusResponse: status, todayResponse: today, authUser: user }),
    [status, today, user],
  )

  /**
   * Report an activity (e.g. viewing a player/team/match).
   *
   * POST /api/v1/activity  body: { type, targetId }
   *
   * If the backend returns updated xp/level (challenge completed), immediately
   * patches the auth user so the UI reflects the change without a full refetch,
   * then also refetches challenges in the background for fresh mission progress.
   */
  const reportActivity = useCallback(async (payload) => {
    const response = await api.reportActivity(payload)
    const normalized = normalizeActivityResponse(response)
    if (normalized) {
      // Immediately update the auth user with new xp/level from the backend.
      if (normalized.xp != null || normalized.level != null) {
        setUser((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            ...(normalized.xp != null && { xp: normalized.xp }),
            ...(normalized.level != null && { level: normalized.level }),
          }
        })
      }

      // Trigger the level-up celebration animation if the backend says so.
      if (normalized.levelUp) {
        showLevelUp({ level: normalized.level, xp: normalized.xp })
      }

      // Background refetch for updated mission progress.
      refetch()
    }
    return response
  }, [setUser, showLevelUp, refetch])

  return { ...data, loading, error, refetch, reportActivity }
}
