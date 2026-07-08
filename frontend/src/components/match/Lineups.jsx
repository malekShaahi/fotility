import { ratingColor } from '@/utils/formatters'

const ORDER = { GK: 0, RB: 1, CB: 1, LB: 1, CM: 2, AM: 2, RW: 3, LW: 3, ST: 3 }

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
    <div className="flex flex-col items-center gap-1 w-14">
      {rating != null && (
        <span
          className="font-mono text-[10px] font-bold px-1.5 py-[1px] rounded-full mb-0.5"
          style={{ background: `${ratingColor(rating)}22`, color: ratingColor(rating) }}
        >
          {rating.toFixed(1)}
        </span>
      )}
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold"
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
  const lines = groupByLine(starters)
  const allRated = ratingsMap && starters.every((p) => ratingsMap[p?.name] != null)

  return (
    <div className="relative rounded-2xl overflow-hidden p-4" style={{ background: 'linear-gradient(180deg, rgba(18,226,154,0.06), transparent)' }}>
      <div className="text-center text-[11px] font-mono text-[var(--color-muted)] mb-3">{team?.formation || ''}</div>
      <div className={`flex flex-col gap-5 ${flip ? 'flex-col-reverse' : ''}`}>
        {lines.map((line, i) => (
          <div key={i} className="flex justify-around">
            {line.map((p, j) => (
              <PlayerDot key={p?.num ?? j} player={p} rating={allRated ? ratingsMap[p?.name] : null} />
            ))}
          </div>
        ))}
      </div>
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
