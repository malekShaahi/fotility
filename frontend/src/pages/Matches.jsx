import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '@/services/api'
import { mapMatch } from '@/services/mappers'
import { toLocalISODate } from '@/utils/dateGroups'
import MatchCard from '@/components/ui/MatchCard'
import GlassCard from '@/components/ui/GlassCard'

function isoDaysFromToday(offset) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return toLocalISODate(d)
}

function dayLabel(iso) {
  const target = new Date(`${iso}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((target - today) / 86400000)
  if (diff === 0) return { short: 'Today', day: 'Today' }
  if (diff === 1) return { short: 'Tomorrow', day: 'Tomorrow' }
  if (diff === -1) return { short: 'Yesterday', day: 'Yesterday' }
  return {
    short: target.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
    day: target.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
  }
}

// Previous 5 days + Today + Next 5 days
const DAY_OFFSETS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]

export default function Matches() {
  const todayIso = useMemo(() => isoDaysFromToday(0), [])
  const [activeDate, setActiveDate] = useState(todayIso)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [cache, setCache] = useState({})
  const scrollRef = useRef(null)

  const dates = useMemo(
    () => DAY_OFFSETS.map((offset) => isoDaysFromToday(offset)),
    []
  )

  const loadDate = useCallback((iso) => {
    setActiveDate(iso)
    if (cache[iso] !== undefined) {
      setMatches(cache[iso])
      setLoading(false)
      return
    }
    setLoading(true)
    api
      .getMatchesByDate(iso)
      .then((res) => {
        const mapped = (res?.matchData || []).map(mapMatch).filter(Boolean)
        setMatches(mapped)
        setCache((prev) => ({ ...prev, [iso]: mapped }))
      })
      .catch(() => {
        setMatches([])
        setCache((prev) => ({ ...prev, [iso]: [] }))
      })
      .finally(() => setLoading(false))
  }, [cache])

  // Initial load
  useEffect(() => {
    loadDate(todayIso)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Scroll the active date pill into view
  useEffect(() => {
    if (scrollRef.current) {
      const active = scrollRef.current.querySelector('[data-active="true"]')
      if (active) {
        active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
      }
    }
  }, [activeDate])

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Matches</h1>

      {/* Horizontal date selector — FotMob style */}
      <div
        ref={scrollRef}
        className="flex gap-1.5 overflow-x-auto pb-3 mb-6 scrollbar-none -mx-1 px-1"
      >
        {dates.map((iso) => {
          const label = dayLabel(iso)
          const isActive = iso === activeDate
          return (
            <button
              key={iso}
              data-active={isActive}
              onClick={() => loadDate(iso)}
              className="shrink-0 flex flex-col items-center rounded-2xl py-2.5 px-3.5 transition-all duration-200 min-w-[62px]"
              style={{
                background: isActive ? 'var(--color-emerald)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${isActive ? 'var(--color-emerald)' : 'rgba(255,255,255,0.06)'}`,
              }}
            >
              <span
                className="text-[10px] font-medium mb-0.5"
                style={{ color: isActive ? 'rgba(0,0,0,0.5)' : 'var(--color-muted-dim)' }}
              >
                {label.day}
              </span>
              <span
                className="text-sm font-bold"
                style={{ color: isActive ? '#06070A' : 'var(--color-white)' }}
              >
                {label.short === 'Today' || label.short === 'Tomorrow' || label.short === 'Yesterday'
                  ? label.short
                  : new Date(`${iso}T00:00:00`).getDate()}
              </span>
            </button>
          )
        })}
      </div>

      {/* Matches list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-3xl bg-[var(--color-surface-2)] animate-pulse" />
          ))}
        </div>
      ) : matches.length > 0 ? (
        <div className="space-y-3">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      ) : (
        <GlassCard className="p-10 text-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <span className="text-2xl">📅</span>
          </div>
          <p className="text-sm text-[var(--color-muted)]">No matches scheduled</p>
          <p className="text-xs text-[var(--color-muted-dim)] mt-1">Try selecting a different date</p>
        </GlassCard>
      )}
    </div>
  )
}