import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch } from '@/services/mappers'
import { toLocalISODate } from '@/utils/dateGroups'
import MatchCard from '@/components/ui/MatchCard'
import GlassCard from '@/components/ui/GlassCard'

function isoDaysFromToday(offset) {
  // NOTE: previously used `d.toISOString().slice(0, 10)`, which reports the
  // date in UTC. For any timezone ahead of UTC, local midnight rolls back
  // to the previous UTC day, so every date sent to the backend — and every
  // date header shown to the user — was off by one day. toLocalISODate
  // reads the local calendar fields directly instead.
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return toLocalISODate(d)
}

function dayLabel(iso) {
  const target = new Date(`${iso}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((target - today) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return target.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

const FUTURE_DAYS = 6 // today + 6 upcoming days
const BATCH_SIZE = 7
const MAX_PAST_LOOKUP_DAYS = 60

const SECTION_TABS = [
  { key: 'previous', label: 'Previous' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
]

export default function Matches() {
  // Default tab is "Today" per UX feedback.
  const [section, setSection] = useState('today')

  const [pastDates, setPastDates] = useState([])
  const [loadingPast, setLoadingPast] = useState(true)

  const todayIso = useMemo(() => isoDaysFromToday(0), [])
  const [activeDate, setActiveDate] = useState(todayIso)

  const [cache, setCache] = useState({})
  const [loadingMatches, setLoadingMatches] = useState(true)

  const futureDates = useMemo(
    () => Array.from({ length: FUTURE_DAYS }, (_, i) => isoDaysFromToday(i + 1)),
    []
  )

  // Scan backward day-by-day (in batches) to find every past day that
  // actually has matches.
  useEffect(() => {
    let alive = true
    async function scan() {
      const found = []
      let offset = -1
      while (alive && Math.abs(offset) <= MAX_PAST_LOOKUP_DAYS) {
        const batchDates = Array.from({ length: BATCH_SIZE }, (_, i) => isoDaysFromToday(offset - i))
        const results = await Promise.all(
          batchDates.map((iso) => api.getMatchesByDate(iso).catch(() => ({ matchData: [] })))
        )
        let batchHasAny = false
        results.forEach((res, i) => {
          if (res?.matchData?.length) {
            found.push(batchDates[i])
            batchHasAny = true
          }
        })
        if (!batchHasAny && found.length) break
        offset -= BATCH_SIZE
      }
      if (alive) {
        setPastDates(found.sort())
        setLoadingPast(false)
      }
    }
    scan()
    return () => {
      alive = false
    }
  }, [])

  const loadDate = useCallback(
    (iso) => {
      setActiveDate(iso)
      if (cache[iso]) return
      setLoadingMatches(true)
      api
        .getMatchesByDate(iso)
        .then((res) => {
          setCache((prev) => ({ ...prev, [iso]: (res?.matchData || []).map(mapMatch) }))
        })
        .catch(() => setCache((prev) => ({ ...prev, [iso]: [] })))
        .finally(() => setLoadingMatches(false))
    },
    [cache]
  )

  // Initial load — today by default.
  useEffect(() => {
    loadDate(todayIso)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Whenever the user switches section, pick the most relevant date for it.
  useEffect(() => {
    if (section === 'today') {
      loadDate(todayIso)
    } else if (section === 'upcoming') {
      const firstFuture = futureDates[0] || todayIso
      loadDate(firstFuture)
    } else if (section === 'previous') {
      if (pastDates.length) {
        loadDate(pastDates[pastDates.length - 1])
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, pastDates])

  const datesForCurrentSection = useMemo(() => {
    if (section === 'previous') return pastDates
    if (section === 'upcoming') return futureDates
    return [todayIso]
  }, [section, pastDates, futureDates, todayIso])

  const matches = cache[activeDate] || []

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Matches</h1>

      {/* Top-level section tabs: Previous / Today / Upcoming */}
      <div className="flex gap-2 mb-5">
        {SECTION_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setSection(t.key)}
            className="shrink-0 rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: section === t.key ? 'rgba(18,226,154,0.14)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${section === t.key ? 'rgba(18,226,154,0.35)' : 'rgba(255,255,255,0.07)'}`,
              color: section === t.key ? 'var(--color-emerald)' : 'var(--color-muted)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Date picker for the active section */}
      {datesForCurrentSection.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-none">
          {datesForCurrentSection.map((iso) => (
            <button
              key={iso}
              onClick={() => loadDate(iso)}
              className="shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: activeDate === iso ? 'rgba(18,226,154,0.14)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${activeDate === iso ? 'rgba(18,226,154,0.35)' : 'rgba(255,255,255,0.07)'}`,
                color: activeDate === iso ? 'var(--color-emerald)' : 'var(--color-muted)',
              }}
            >
              {dayLabel(iso)}
            </button>
          ))}
          {section === 'previous' && loadingPast && (
            <span className="shrink-0 text-xs text-[var(--color-muted)] self-center px-2">Loading history…</span>
          )}
        </div>
      ) : section === 'previous' && loadingPast ? (
        <div className="mb-5 text-xs text-[var(--color-muted)]">Loading history…</div>
      ) : (
        <div className="mb-5 text-xs text-[var(--color-muted)]">No previous matches found.</div>
      )}

      {loadingMatches ? (
        <div className="py-16 text-center text-sm text-[var(--color-muted)]">Loading matches…</div>
      ) : matches.length ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      ) : (
        <GlassCard className="p-6 text-center text-sm text-[var(--color-muted)]">
          No matches on this day.
        </GlassCard>
      )}
    </div>
  )
}
