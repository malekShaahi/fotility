import { sanitizeNumber } from '@/utils/formatters'
import { ratingColor } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'

export default function PlayerRatings({ ratings, homeName, awayName }) {
  const { language, t } = useLanguage()
  // Mapper now returns ALL rated players (not just top 5).
  // Sort by rating descending and take top 5 for display.
  const home = [...(ratings?.home ?? [])].sort((a, b) => (b?.rating ?? 0) - (a?.rating ?? 0)).slice(0, 5)
  const away = [...(ratings?.away ?? [])].sort((a, b) => (b?.rating ?? 0) - (a?.rating ?? 0)).slice(0, 5)
  const groups = [
    { label: homeName ?? 'Home', list: home },
    { label: awayName ?? 'Away', list: away },
  ]

  if (home.length === 0 && away.length === 0) {
    return (
      <p className="text-xs text-[var(--color-muted)] py-2 text-center">{t('match.noRatings')}</p>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {groups.map((group) => (
        <div key={group.label}>
          <h3 className="text-sm font-semibold mb-3">{group.label}</h3>
          <div className="space-y-1">
            {group.list.length ? (
              group.list.map((p, i) => {
                const rating = p?.rating != null ? sanitizeNumber(p.rating, null) : null
                const displayName = getLocalizedName(p, language) || '—'
                return (
                  <div
                    key={p?.name ?? i}
                    className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {p?.isMotm && (
                        <span className="text-[10px] px-1.5 py-[1px] rounded-full font-bold shrink-0"
                          style={{ background: 'rgba(255,215,0,0.2)', color: '#ffd700' }}
                        >
                          MOTM
                        </span>
                      )}
                      <span className="text-sm truncate">{displayName}</span>
                    </div>
                    {rating != null ? (
                      <span
                        className="font-mono text-xs font-bold w-9 h-6 rounded-md flex items-center justify-center shrink-0"
                        style={{ background: `color-mix(in srgb, ${ratingColor(rating)} 13%, transparent)`, color: ratingColor(rating) }}
                      >
                        {rating.toFixed(1)}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-[var(--color-muted-dim)] w-9 h-6 rounded-md flex items-center justify-center shrink-0">
                        —
                      </span>
                    )}
                  </div>
                )
              })
            ) : (
              <p className="text-xs text-[var(--color-muted)] py-2">{t('match.noRatingsYet')}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}