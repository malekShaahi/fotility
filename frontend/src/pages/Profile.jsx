import GlassCard from '@/components/ui/GlassCard'
import { leagues } from '@/data/mockData'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Profile() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Profile</h1>

      <GlassCard className="p-6 mb-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl" style={{ background: 'linear-gradient(135deg, var(--color-violet), var(--color-electric))' }} />
        <div>
          <div className="font-display text-lg font-semibold">Guest Fan</div>
          <div className="text-sm text-[var(--color-muted)]">Following 3 leagues · 6 teams</div>
        </div>
      </GlassCard>

      <h2 className="text-sm font-semibold mb-3">Followed leagues</h2>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {leagues.slice(0, 3).map((l) => {
          const Icon = getLeagueIcon(l.name)
          return (
            <GlassCard key={l.id} tilt={false} className="p-4 flex items-center gap-3">
              <Icon className="w-5 h-5 shrink-0" style={{ color: l.color, display: 'block' }} />
              <span className="text-sm font-medium">{l.name}</span>
            </GlassCard>
          )
        })}
      </div>
    </div>
  )
}
