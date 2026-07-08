import { useNavigate } from 'react-router-dom'
import SectionHeader from '@/components/ui/SectionHeader'
import GlassCard from '@/components/ui/GlassCard'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function FeaturedLeagues({ leagues }) {
  const navigate = useNavigate()
  const list = Array.isArray(leagues) ? leagues : []
  return (
    <section className="mb-8">
      <SectionHeader title="Featured leagues" to="/leagues" />
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 scrollbar-none">
        {list.map((l) => {
          const Icon = getLeagueIcon(l?.name)
          const color = l?.color || 'var(--color-emerald)'
          return (
            <GlassCard
              key={l?.id}
              tilt={false}
              onClick={() => navigate(`/leagues/${l?.id}`)}
              whileTap={{ scale: 0.96 }}
              className="w-[132px] shrink-0 p-4 cursor-pointer flex flex-col items-center justify-center gap-2.5 text-center"
            >
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: `${color}22`,
                  border: `1px solid ${color}44`,
                }}
              >
                <Icon
                  className="w-5 h-5"
                  style={{ color, display: 'block', margin: '0 auto' }}
                />
              </div>
              <div className="w-full">
                <div className="text-sm font-semibold leading-tight">{l?.name}</div>
                <div className="text-[11px] text-[var(--color-muted)] mt-0.5">{l?.country}</div>
              </div>
            </GlassCard>
          )
        })}
      </div>
    </section>
  )
}
