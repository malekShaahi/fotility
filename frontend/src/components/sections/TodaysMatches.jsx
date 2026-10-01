import { useEffect, useMemo, useState } from 'react'
import MatchCard from '@/components/ui/MatchCard'
import SectionHeader from '@/components/ui/SectionHeader'
import { groupMatchesByDay, sortMatchesByPriority } from '@/utils/dateGroups'
import { useLanguage } from '@/context/LanguageContext'

export default function TodaysMatches({ matches, title = 'Matches' }) {
  const { language } = useLanguage()
  const list = Array.isArray(matches) ? matches : []
  const days = useMemo(() => groupMatchesByDay(list, language), [list, language])
  const [activeKey, setActiveKey] = useState(days[0]?.key)

  // Keep the selected tab valid when the data (and therefore the day groups) change
  useEffect(() => {
    setActiveKey((current) => (days.some((d) => d.key === current) ? current : days[0]?.key))
  }, [days])

  const activeDay = days.find((d) => d.key === activeKey) || days[0]

  // Within the active day, live matches should always surface first
  const grouped = sortMatchesByPriority(activeDay?.matches || []).reduce((acc, m) => {
    const key = m?.leagueName ?? 'Other'
    acc[key] = acc[key] || []
    acc[key].push(m)
    return acc
  }, {})

  if (!days.length) return null

  return (
    <section className="mb-8">
      <SectionHeader title={title} to="/matches" />

      {/* Day selector tabs (only show if there's more than one day) */}
      {days.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 mb-4 scrollbar-none">
          {days.map((d) => (
            <button
              key={d.key}
              onClick={() => setActiveKey(d.key)}
              className="shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: activeKey === d.key ? 'var(--color-primary-a14)' : 'color-mix(in srgb, var(--color-white) 3%, transparent)',
                border: `1px solid ${activeKey === d.key ? 'var(--color-primary-a35)' : 'color-mix(in srgb, var(--color-white) 7%, transparent)'}`,
                color: activeKey === d.key ? 'var(--color-emerald)' : 'var(--color-muted)',
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-5">
        {Object.entries(grouped).map(([league, lgMatches]) => (
          <div key={league}>
            <div className="sticky sticky-below-header z-10 py-1.5 mb-2 bg-[var(--color-void)]/95 -mx-1 px-1 rounded-lg">
              <span className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wide">{league}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {lgMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}