import { ratingColor, sanitizeNumber } from '@/utils/formatters'

export default function PlayerRatings({ ratings, homeName, awayName }) {
  const home = ratings?.home ?? []
  const away = ratings?.away ?? []
  const groups = [
    { label: homeName ?? 'Home', list: home },
    { label: awayName ?? 'Away', list: away },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {groups.map((group) => (
        <div key={group.label}>
          <h3 className="text-sm font-semibold mb-3">{group.label}</h3>
          <div className="space-y-1">
            {group.list.length ? (
              group.list.map((p, i) => {
                const rating = sanitizeNumber(p?.rating, 0)
                return (
                  <div key={p?.name ?? i} className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-white/[0.02] transition-colors">
                    <span className="text-sm">{p?.name ?? '—'}</span>
                    <span
                      className="font-mono text-xs font-bold w-9 h-6 rounded-md flex items-center justify-center"
                      style={{ background: `${ratingColor(rating)}22`, color: ratingColor(rating) }}
                    >
                      {rating.toFixed(1)}
                    </span>
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-[var(--color-muted)] py-2">No ratings yet.</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}