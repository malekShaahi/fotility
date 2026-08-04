import { FiClock } from 'react-icons/fi'
import GlassCard from '@/components/ui/GlassCard'
import FactGroup from './FactGroup'

/**
 * Facts tab content — renders ONLY static match information groups.
 * All live-related data (Live Match, event feed, VAR, etc.) has been
 * moved to the Stats tab. Uses existing components/styling.
 */
export default function FactsSection({ facts }) {
  const groups = facts?.groups || []
  const hasAnything = groups.length > 0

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
      <GlassCard tilt={false} className="p-5">
        {groups.map((g) => (
          <FactGroup key={g.name} name={g.name} items={g.items} />
        ))}
      </GlassCard>
    </div>
  )
}