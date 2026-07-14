import { FiClock } from 'react-icons/fi'
import GlassCard from '@/components/ui/GlassCard'
import FactGroup from './FactGroup'
import FactsFeedItem from './FactsFeedItem'

/**
 * Facts tab content — renders grouped fact cards followed by a chronological
 * live event feed (newest first). Only backend-provided data is rendered;
 * groups/feed with no data simply don't appear. Uses only existing
 * components/styling (GlassCard, empty-state pattern) already used elsewhere
 * on the Match Details page.
 */
export default function FactsSection({ facts }) {
  const groups = facts?.groups || []
  const feed = facts?.eventFeed || []
  const hasAnything = groups.length > 0 || feed.length > 0

  if (!hasAnything) {
    return (
      <GlassCard tilt={false} className="p-5">
        <div className="flex flex-col items-center justify-center py-10 text-[var(--color-muted)]">
          <div className="w-10 h-10 rounded-full flex items-center justify-center mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <FiClock className="w-5 h-5" />
          </div>
          <p className="text-sm">No match facts available.</p>
        </div>
      </GlassCard>
    )
  }

  return (
    <div className="space-y-4">
      {groups.length > 0 && (
        <GlassCard tilt={false} className="p-5">
          {groups.map((g) => (
            <FactGroup key={g.name} name={g.name} items={g.items} />
          ))}
        </GlassCard>
      )}

      {feed.length > 0 && (
        <GlassCard tilt={false} className="p-5">
          <h3 className="text-sm font-semibold mb-2">Match Events</h3>
          <div>
            {feed.map((item) => (
              <FactsFeedItem key={item.id} item={item} />
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  )
}
