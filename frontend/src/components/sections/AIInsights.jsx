import GlassCard from '@/components/ui/GlassCard'
import { HiOutlineSparkles } from 'react-icons/hi2'

export default function AIInsights({ match }) {
  // Only render if we have real prediction data from the backend
  if (!match?.prediction) return null
  return (
    <section className="mb-8">
      <GlassCard tilt={false} className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <HiOutlineSparkles className="w-4 h-4" style={{ color: 'var(--color-cyan)' }} />
          <h2 className="font-display text-base font-semibold">AI Match Insight</h2>
        </div>
        <div className="mt-4 flex items-center gap-1.5 h-2 rounded-full overflow-hidden bg-white/5">
          <div className="h-full" style={{ width: `${match.prediction.home ?? 33}%`, background: 'var(--color-emerald)' }} />
          <div className="h-full" style={{ width: `${match.prediction.draw ?? 34}%`, background: 'var(--color-muted-dim)' }} />
          <div className="h-full" style={{ width: `${match.prediction.away ?? 33}%`, background: 'var(--color-electric)' }} />
        </div>
        <div className="flex justify-between mt-2 text-[11px] font-mono text-[var(--color-muted)]">
          <span>{match?.home?.short ?? match?.home?.name ?? 'Home'} win {match.prediction.home ?? 0}%</span>
          <span>Draw {match.prediction.draw ?? 0}%</span>
          <span>{match?.away?.short ?? match?.away?.name ?? 'Away'} win {match.prediction.away ?? 0}%</span>
        </div>
      </GlassCard>
    </section>
  )
}