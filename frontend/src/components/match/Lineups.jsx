import { memo, useMemo } from 'react'
import { sanitizeNumber, ratingColor } from '@/utils/formatters'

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

// Prefer `playerId`, fall back to `id`. Never match by array index.
function playerKey(p) {
  const id = p?.playerId ?? p?.id
  return id != null ? String(id) : null
}

// Small badge reused everywhere a rating needs to render — keeps the
// existing colors/gradients/sizing and the '—' fallback for unrated players.
function RatingBadge({ rating, size = 'sm' }) {
  const safeRating = sanitizeNumber(rating, null)
  const cls = size === 'sm'
    ? 'font-mono text-[10px] font-bold px-1.5 py-[1px] rounded-full'
    : 'font-mono text-xs font-bold w-9 h-6 rounded-md flex items-center justify-center'
  if (safeRating == null) {
    return <span className={`${cls} text-[var(--color-muted-dim)]`}>—</span>
  }
  return (
    <span
      className={cls}
      style={{ background: `color-mix(in srgb, ${ratingColor(safeRating)} 13%, transparent)`, color: ratingColor(safeRating) }}
    >
      {safeRating.toFixed(1)}
    </span>
  )
}

const PlayerDot = memo(function PlayerDot({ player, rating, isMotm }) {
  if (!player) return null
  return (
    <div className="flex flex-col items-center gap-1 w-12">
      <RatingBadge rating={rating} size="sm" />
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0"
        style={{
          background: isMotm ? 'rgba(255,215,0,0.15)' : 'var(--color-surface-2)',
          border: isMotm ? '1px solid rgba(255,215,0,0.4)' : '1px solid rgba(255,255,255,0.1)',
        }}
        title={isMotm ? 'Player of the Match' : undefined}
      >
        {player.num ?? ''}
      </div>
      <span className="text-[10px] text-center leading-tight text-[var(--color-muted)] truncate w-full">{player.name ?? ''}</span>
    </div>
  )
}, (prev, next) => (
  prev.player === next.player && prev.rating === next.rating && prev.isMotm === next.isMotm
))

// Substitute row: name on the left, rating badge on the right — only
// re-renders when this specific player's rating (or MOTM flag) changes.
const SubRow = memo(function SubRow({ player, rating, isMotm }) {
  if (!player) return null
  return (
    <div className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-white/[0.02] transition-colors">
      <div className="flex items-center gap-2 min-w-0">
        {isMotm && (
          <span className="text-[10px] px-1.5 py-[1px] rounded-full font-bold shrink-0"
            style={{ background: 'rgba(255,215,0,0.2)', color: '#ffd700' }}
          >
            MOTM
          </span>
        )}
        {player.num != null && (
          <span className="font-mono text-[11px] text-[var(--color-muted-dim)] w-5 shrink-0">{player.num}</span>
        )}
        <span className="text-sm truncate">{player.name ?? '—'}</span>
      </div>
      <RatingBadge rating={rating} size="lg" />
    </div>
  )
}, (prev, next) => (
  prev.player === next.player && prev.rating === next.rating && prev.isMotm === next.isMotm
))

function Pitch({ team, ratingsMap, motmSet, flip }) {
  const starters = team?.startXI ?? []
  if (!starters.length) {
    return (
      <div className="rounded-2xl p-8 text-center text-xs text-[var(--color-muted)]"
        style={{ background: 'linear-gradient(180deg, rgba(18,226,154,0.06), transparent)', minHeight: 200 }}
      >
        No lineup data
      </div>
    )
  }

  return (
    <div className="relative rounded-2xl overflow-hidden p-3" style={{ background: 'linear-gradient(180deg, rgba(18,226,154,0.06), transparent)' }}>
      <div className="text-center text-[11px] font-mono text-[var(--color-muted)] mb-2">{team?.formation || ''}</div>

      {starters.every((p) => p?.x != null && p?.y != null) ? (
        <div className="relative w-full" style={{ aspectRatio: '3 / 4' }}>
          <div className="absolute inset-0 rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.08)' }} />
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          />
          {starters.map((p, i) => {
            const top = (flip ? 1 - p.y : p.y) * 100
            const left = p.x * 100
            const key = playerKey(p)
            return (
              <div
                key={p?.num ?? i}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ top: `${top}%`, left: `${left}%` }}
              >
                <PlayerDot
                  player={p}
                  rating={key ? ratingsMap.get(key) ?? null : null}
                  isMotm={key ? motmSet.has(key) : false}
                />
              </div>
            )
          })}
        </div>
      ) : (
        <div className={`flex flex-col gap-5 py-4 ${flip ? 'flex-col-reverse' : ''}`}>
          {groupByLine(starters).map((line, i) => (
            <div key={i} className="flex justify-around">
              {line.map((p, j) => {
                const key = playerKey(p)
                return (
                  <PlayerDot
                    key={p?.num ?? j}
                    player={p}
                    rating={key ? ratingsMap.get(key) ?? null : null}
                    isMotm={key ? motmSet.has(key) : false}
                  />
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Substitutes({ subs, ratingsMap, motmSet }) {
  if (!subs?.length) return null
  return (
    <div className="mt-4">
      <h4 className="text-xs font-semibold text-[var(--color-muted)] mb-2 px-2">Substitutes</h4>
      <div className="space-y-0.5">
        {subs.map((p, i) => {
          const key = playerKey(p)
          return (
            <SubRow
              key={key ?? p?.num ?? i}
              player={p}
              rating={key ? ratingsMap.get(key) ?? null : null}
              isMotm={key ? motmSet.has(key) : false}
            />
          )
        })}
      </div>
    </div>
  )
}

export default function Lineups({ lineups, ratings, homeName, awayName }) {
  const home = lineups?.home ?? { startXI: [], subs: [] }
  const away = lineups?.away ?? { startXI: [], subs: [] }

  // Build the id → rating lookup once per ratings payload (from
  // content.playerStats via the mapper) instead of re-scanning arrays
  // for every player on every render.
  const ratingsMap = useMemo(
    () => new Map(Object.entries(ratings?.byId ?? {})),
    [ratings?.byId]
  )
  const motmSet = useMemo(
    () => new Set(ratings?.motmIds ?? []),
    [ratings?.motmIds]
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div>
        <h3 className="text-sm font-semibold mb-3">{homeName}</h3>
        <Pitch team={home} ratingsMap={ratingsMap} motmSet={motmSet} />
        <Substitutes subs={home.subs} ratingsMap={ratingsMap} motmSet={motmSet} />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">{awayName}</h3>
        <Pitch team={away} ratingsMap={ratingsMap} motmSet={motmSet} flip />
        <Substitutes subs={away.subs} ratingsMap={ratingsMap} motmSet={motmSet} />
      </div>
    </div>
  )
}
