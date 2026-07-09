import { ratingColor } from '@/utils/formatters'

// Fallback grouping (used only when per-player x/y coordinates aren't
// available, e.g. the local mock data). Covers both specific position
// codes and the coarse GK/DF/MF/FW buckets the mapper produces.
const ORDER = {
  GK: 0,
  DF: 1, RB: 1, CB: 1, LB: 1,
  MF: 2, CM: 2, AM: 2, DM: 2,
  FW: 3, RW: 3, LW: 3, ST: 3,
}

function groupByLine(startXI = []) {
  const lines = { 0: [], 1: [], 2: [], 3: [] }
  ;(startXI || []).forEach((p) => {
    const k = ORDER[p?.pos] ?? 2
    lines[k].push(p)
  })
  return Object.values(lines).filter((l) => l && l.length)
}

function PlayerDot({ player, rating }) {
  if (!player) return null
  return (
    <div className="flex flex-col items-center gap-1 w-12">
      {rating != null && (
        <span
          className="font-mono text-[10px] font-bold px-1.5 py-[1px] rounded-full mb-0.5"
          style={{ background: `${ratingColor(rating)}22`, color: ratingColor(rating) }}
        >
          {rating.toFixed(1)}
        </span>
      )}
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0"
        style={{ background: 'var(--color-surface-2)', border: '1px solid rgba(255,255,255,0.1)' }}
      >
        {player.num ?? ''}
      </div>
      <span className="text-[10px] text-center leading-tight text-[var(--color-muted)] truncate w-full">{player.name ?? ''}</span>
    </div>
  )
}

function Pitch({ team, ratingsMap, flip }) {
  const starters = team?.startXI ?? []
  if (!starters.length) {
    return (
      <div className="rounded-2xl p-6 text-center text-xs text-[var(--color-muted)]"
        style={{ background: 'linear-gradient(180deg, rgba(18,226,154,0.06), transparent)' }}
      >
        No lineup data
      </div>
    )
  }
  const allRated = ratingsMap && starters.every((p) => ratingsMap[p?.name] != null)
  // Real per-player pitch coordinates (from the backend) give an accurate,
  // position-specific vertical layout. Only fall back to coarse line
  // grouping when they're missing (e.g. local mock data).
  const hasCoords = starters.every((p) => p?.x != null && p?.y != null)

  return (
    <div className="relative rounded-2xl overflow-hidden p-3" style={{ background: 'linear-gradient(180deg, rgba(18,226,154,0.06), transparent)' }}>
      <div className="text-center text-[11px] font-mono text-[var(--color-muted)] mb-2">{team?.formation || ''}</div>

      {hasCoords ? (
        <div className="relative w-full" style={{ aspectRatio: '3 / 4' }}>
          {/* pitch markings */}
          <div className="absolute inset-0 rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.08)' }} />
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          />
          {starters.map((p, i) => {
            // y: 0 = own goal, 1 = opposing goal. Lay the team out with its
            // GK at the top and forwards at the bottom by default; flip
            // (used for the away side) mirrors that so the two teams read
            // as facing one another.
            const top = (flip ? 1 - p.y : p.y) * 100
            const left = p.x * 100
            return (
              <div
                key={p?.num ?? i}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ top: `${top}%`, left: `${left}%` }}
              >
                <PlayerDot player={p} rating={allRated ? ratingsMap[p?.name] : null} />
              </div>
            )
          })}
        </div>
      ) : (
        <div className={`flex flex-col gap-5 ${flip ? 'flex-col-reverse' : ''}`}>
          {groupByLine(starters).map((line, i) => (
            <div key={i} className="flex justify-around">
              {line.map((p, j) => (
                <PlayerDot key={p?.num ?? j} player={p} rating={allRated ? ratingsMap[p?.name] : null} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Lineups({ lineups, ratings, homeName, awayName }) {
  const home = lineups?.home ?? { startXI: [] }
  const away = lineups?.away ?? { startXI: [] }
  const homeRatingsList = ratings?.home ?? []
  const awayRatingsList = ratings?.away ?? []
  const homeRatingsMap = homeRatingsList.length
    ? Object.fromEntries(homeRatingsList.map((p) => [p?.name, p?.rating]))
    : null
  const awayRatingsMap = awayRatingsList.length
    ? Object.fromEntries(awayRatingsList.map((p) => [p?.name, p?.rating]))
    : null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div>
        <h3 className="text-sm font-semibold mb-2">{homeName}</h3>
        <Pitch team={home} ratingsMap={homeRatingsMap} />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-2">{awayName}</h3>
        <Pitch team={away} ratingsMap={awayRatingsMap} flip />
      </div>
    </div>
  )
}
