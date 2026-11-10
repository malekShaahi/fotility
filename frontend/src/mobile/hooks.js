import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch } from '@/services/mappers'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import useLiveMatchesSocket from '@/hooks/useLiveMatchesSocket'
import { toLocalISODate } from '@/utils/dateGroups'
import { teamView, playerView } from '@/components/profile/profileHelpers'

/** Followed teams of the signed-in user, normalised for display. */
export function useFollowedTeams() {
  const { user, loggedIn } = useAuth()
  const { language } = useLanguage()
  return useMemo(
    () => (Array.isArray(user?.teams) ? user.teams : []).map((x) => teamView(x, language)).filter(Boolean),
    [user, language],
  )
}

export function useFollowedPlayers() {
  const { user } = useAuth()
  const { language } = useLanguage()
  return useMemo(
    () => (Array.isArray(user?.players) ? user.players : []).map((x) => playerView(x, language)).filter(Boolean),
    [user, language],
  )
}

/** Live matches: HTTP once + websocket pushes (same room the desktop home uses). */
export function useLiveMatches() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    api.getLiveMatches()
      .then((r) => { if (alive.current) setMatches((r?.liveMatches || []).map(mapMatch).filter(Boolean)) })
      .catch(() => {})
      .finally(() => { if (alive.current) setLoading(false) })
    return () => { alive.current = false }
  }, [])

  useLiveMatchesSocket(useCallback((raw) => {
    setMatches((Array.isArray(raw) ? raw : []).map(mapMatch).filter(Boolean))
    setLoading(false)
  }, []))

  return { matches, loading }
}

/** Today's matches; if the day is empty, walks forward to the next day that has some. */
export function useUpcomingDay() {
  const [state, setState] = useState({ matches: [], loading: true, error: false, offset: 0 })
  const [key, setKey] = useState(0)
  useEffect(() => {
    let on = true
    ;(async () => {
      setState((s) => ({ ...s, loading: true, error: false }))
      for (let offset = 0; offset <= 7; offset += 1) {
        const d = new Date(); d.setDate(d.getDate() + offset)
        try {
          const res = await api.getMatchesByDate(toLocalISODate(d))
          const list = (res?.matchData || []).map(mapMatch).filter(Boolean)
          if (list.length) { if (on) setState({ matches: list, loading: false, error: false, offset }); return }
        } catch {
          if (offset === 0) { if (on) setState({ matches: [], loading: false, error: true, offset }); return }
        }
      }
      if (on) setState({ matches: [], loading: false, error: false, offset: 0 })
    })()
    return () => { on = false }
  }, [key])
  return { ...state, retry: () => setKey((k) => k + 1) }
}

/** Not-started matches for the home hero: today's remaining fixtures, or the next day that has some (max a week). */
export function useHeroUpcoming() {
  const [state, setState] = useState({ matches: [], loading: true })
  useEffect(() => {
    let on = true
    const load = async () => {
      for (let offset = 0; offset <= 7; offset += 1) {
        const d = new Date(); d.setDate(d.getDate() + offset)
        try {
          const res = await api.getMatchesByDate(toLocalISODate(d))
          const list = (res?.matchData || []).map(mapMatch).filter((m) => m && m.status === 'UPCOMING' && m.kickoff)
          if (list.length) {
            list.sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff))
            if (on) setState({ matches: list, loading: false })
            return
          }
        } catch { /* try the next day */ }
      }
      if (on) setState({ matches: [], loading: false })
    }
    load()
    // Re-check every few minutes so a match that just kicked off leaves the "upcoming" slider.
    const id = setInterval(load, 5 * 60 * 1000)
    return () => { on = false; clearInterval(id) }
  }, [])
  return state
}

/* ---- Followed-team summaries (next/last match) — cached per session ---- */
const summaryCache = new Map()

const readDate = (d) => {
  if (!d) return ''
  if (typeof d === 'string') return d
  return d.$date || d.utcTime?.$date || d.utcTime || ''
}

/** Reduce the (large) /team/:id payload to what the mobile cards need. */
export function summarizeTeam(raw, id) {
  const team = raw?.team || raw?.data?.team || raw?.data || raw?.result || raw?.resualt || raw
  const fx = team?.fixtures?.allFixtures || {}
  const norm = (m) => {
    if (!m) return null
    const home = m.home || {}
    const away = m.away || {}
    const status = m.status || {}
    const date = readDate(status.utcTime || m.utcTime || m.date)
    const scoreStr = status.scoreStr || m.scoreStr || ''
    const [hs, as] = String(scoreStr).split('-').map((n) => parseInt(n, 10))
    return {
      id: m.id ?? m.matchId,
      date,
      finished: !!status.finished,
      started: !!status.started,
      scoreStr,
      homeScore: Number.isNaN(hs) ? null : hs,
      awayScore: Number.isNaN(as) ? null : as,
      homeId: home.id, awayId: away.id,
      homeName: home.name, awayName: away.name,
      opponent: String(home.id) === String(id) ? away : home,
      isHome: String(home.id) === String(id),
      tournament: m.tournament?.name || m.leagueName || '',
    }
  }
  const next = norm(fx.nextMatch?.[0])
  const lasts = (fx.lastMatch || []).map(norm).filter(Boolean)
  const ranks = team?.history?.historicalTableData?.ranks || []
  return { next, lasts, ranks, team }
}

export function useTeamSummaries(ids) {
  const [data, setData] = useState({})
  const key = ids.join(',')
  useEffect(() => {
    let on = true
    const todo = ids.filter((id) => !summaryCache.has(String(id)))
    ids.forEach((id) => { const c = summaryCache.get(String(id)); if (c) setData((d) => ({ ...d, [id]: c })) })
    todo.slice(0, 12).forEach((id) => {
      api.getTeam(id)
        .then((raw) => {
          const s = summarizeTeam(raw, id)
          summaryCache.set(String(id), s)
          if (on) setData((d) => ({ ...d, [id]: s }))
        })
        .catch(() => { if (on) setData((d) => ({ ...d, [id]: { failed: true } })) })
    })
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return data
}

export const leagueLogo = (id) => (id != null ? `https://images.fotmob.com/image_resources/logo/leaguelogo/${id}.png` : null)
