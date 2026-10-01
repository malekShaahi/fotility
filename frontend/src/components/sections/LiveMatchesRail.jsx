import MatchCard from '@/components/ui/MatchCard'
import SectionHeader from '@/components/ui/SectionHeader'
import { isMatchLive } from '@/utils/formatters'

export default function LiveMatchesRail({ matches }) {
  const list = Array.isArray(matches) ? matches : []
  const live = list.filter(isMatchLive)

  return (
    <section className="mb-8">
      <SectionHeader title="Live now" to="/live" count={live.length} pulse={live.length > 0} />
      {live.length ? (
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 snap-x snap-mandatory scrollbar-none">
          {live.map((m) => (
            <div key={m.id} className="snap-start">
              <MatchCard match={m} compact />
            </div>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl px-4 py-6 text-center text-sm text-[var(--color-muted)]"
          style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
        >
          No match is currently in progress.
        </div>
      )}
    </section>
  )
}
