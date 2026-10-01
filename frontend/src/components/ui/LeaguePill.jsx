import { getLeagueIcon } from '@/utils/leagueIcons'

export default function LeaguePill({ league, active, onClick }) {
  const name = league?.name ?? ''
  const Icon = getLeagueIcon(name)
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
      style={{
        background: active ? 'var(--color-primary-a14)' : 'color-mix(in srgb, var(--color-white) 3%, transparent)',
        border: `1px solid ${active ? 'var(--color-primary-a35)' : 'color-mix(in srgb, var(--color-white) 7%, transparent)'}`,
        color: active ? 'var(--color-emerald)' : 'var(--color-muted)',
      }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" style={{ display: 'block' }} />
      {name}
    </button>
  )
}
