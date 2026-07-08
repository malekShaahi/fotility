import GlassCard from '@/components/ui/GlassCard'
import { HiOutlineSparkles } from 'react-icons/hi2'

export default function AIInsights({ match }) {
  if (!match) return null
  return (
    <section className="mb-8">
      <GlassCard tilt={false} className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <HiOutlineSparkles className="w-4 h-4" style={{ color: 'var(--color-cyan)' }} />
          <h2 className="font-display text-base font-semibold">AI Match Insight</h2>
        </div>
        <p className="text-sm text-[var(--color-muted)] leading-relaxed">
          <span className="text-[var(--color-white)] font-medium">{match?.home?.name ?? 'Home'}</span> are controlling territory with{' '}
          <span className="text-[var(--color-emerald)] font-mono">54%</span> possession and a higher xG — a set-piece or
          a break on the counter looks like the most probable route to the opening goal.
        </p>
        <div className="mt-4 flex items-center gap-1.5 h-2 rounded-full overflow-hidden bg-white/5">
          <div className="h-full" style={{ width: '41%', background: 'var(--color-emerald)' }} />
          <div className="h-full" style={{ width: '29%', background: 'var(--color-muted-dim)' }} />
          <div className="h-full" style={{ width: '30%', background: 'var(--color-electric)' }} />
        </div>
        <div className="flex justify-between mt-2 text-[11px] font-mono text-[var(--color-muted)]">
          <span>{match?.home?.short ?? match?.home?.name ?? 'Home'} win 41%</span>
          <span>Draw 29%</span>
          <span>{match?.away?.short ?? match?.away?.name ?? 'Away'} win 30%</span>
        </div>
      </GlassCard>
    </section>
  )
}
