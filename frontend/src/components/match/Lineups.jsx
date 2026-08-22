import { useEffect, useMemo, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  User, X, ArrowRight, ChevronRight,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { sanitizeNumber, ratingColor } from '@/utils/formatters'

const ORDER = { GK: 0, DF: 1, RB: 1, CB: 1, LB: 1, MF: 2, CM: 2, AM: 2, DM: 2, FW: 3, RW: 3, LW: 3, ST: 3 }
const key = (p) => p?.playerId ?? p?.id

/**
 * Deterministic sort for players inside a position row (or the bench).
 *
 * Order by the on-pitch horizontal coordinate when the backend provides one
 * (FotMob verticalLayout.x), then by shirt number, then by name, and finally
 * by player id as a last-resort tie-breaker.  Because every comparison is
 * derived from stable player data — never from the source array position —
 * the lineup keeps its shape even when a WebSocket update delivers the same
 * players in a different order.
 */
const comparePlayers = (a, b) => {
  const ax = Number(a?.x)
  const bx = Number(b?.x)
  const aHasX = Number.isFinite(ax)
  const bHasX = Number.isFinite(bx)
  if (aHasX !== bHasX) return aHasX ? -1 : 1
  if (aHasX && ax !== bx) return ax - bx

  const an = Number(a?.num)
  const bn = Number(b?.num)
  const aHasNum = Number.isFinite(an) && an > 0
  const bHasNum = Number.isFinite(bn) && bn > 0
  if (aHasNum !== bHasNum) return aHasNum ? -1 : 1
  if (aHasNum && an !== bn) return an - bn

  const aname = a?.name || ''
  const bname = b?.name || ''
  if (aname !== bname) return aname.localeCompare(bname)

  return String(key(a)).localeCompare(String(key(b)))
}

const group = (a) => {
  const buckets = [[], [], [], []]
  ;(a || []).forEach((p) => buckets[ORDER[p?.pos] ?? 2].push(p))
  return buckets
    .filter((arr) => arr.length)
    .map((row) => [...row].sort(comparePlayers))
}

const playerImageFrom = (data) => {
  if (!data) return ''
  const raw = data?.playerIcon || data?.imageUrl || data?.image || data?.photo || data?.playerImage || data?.imagePath
  if (!raw || typeof raw !== 'string') return ''
  if (/(\.(?:png|jpe?g|webp|gif|svg))$/i.test(raw)) return raw
  return `${raw}.png`
}

const ensureHex = (c) => (c && c.startsWith('#') ? c : c ? `#${c}` : '#12e29a')

/**
 * Player avatar for lineups. Rendered directly from the fotmob image URL
 * convention — no per-player profile request (previously N+1 HTTP calls).
 * Falls back to a placeholder icon on missing id / image error.
 */
function ProfileImage({ id, name, small = false, size }) {
  const dim = size ?? (small ? 32 : 56)
  const src = id ? `https://images.fotmob.com/image_resources/playerimages/${id}.png` : ''

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10 ${small ? '' : 'shadow-lg'}`}
      style={{ width: dim, height: dim }}
    >
      {src ? (
        <img
          src={src}
          alt={name || ''}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
        />
      ) : null}
      <User
        className={`text-[var(--color-muted)] ${src ? 'hidden' : ''}`}
        style={{ width: dim * 0.45, height: dim * 0.45 }}
      />
    </span>
  )
}

function StatChip({ label, value, accent }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl bg-white/[.04] px-3 py-2.5">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">{label}</p>
      <p className="mt-0.5 text-sm font-bold" style={accent ? { color: accent } : undefined}>{value ?? '\u2014'}</p>
    </div>
  )
}

/* ========================================================================
   PlayerModal - Redesigned for perfect alignment, smooth animations,
   edge-clipping prevention, and visual consistency.
   ======================================================================== */
function PlayerModal({ player, onClose }) {
  const id = key(player)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setData(null)
    const c = new AbortController()
    api.getPlayerProfile(id, c.signal)
      .then((r) => {
        const unwrapped = r?.player || r?.data?.player || r?.data || r?.result || r?.resualt || r
        setData(unwrapped)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      c.abort()
    }
  }, [id, onClose])

  if (!player) return null

  const name = data?.name || data?.playerName || player?.name || 'Player'
  const teamName = data?.team || data?.teamName || player?.primaryTeamName || ''
  const position = data?.position?.label || player?.pos || ''
  const image = playerImageFrom(data)
  const teamColors = data?.primaryTeam?.teamColors || {}
  const teamColor = ensureHex(teamColors.color || '#12e29a')

  const goToPlayer = () => {
    onClose()
    nav(`/player/${id}`)
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

        {/* Modal container - centered with safe margins */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} profile`}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.8 }}
          className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-white/[.08] bg-[var(--color-surface)] shadow-2xl"
          style={{ maxHeight: 'min(85vh, 520px)', margin: 'auto' }}
        >
          {/* Team color accent bar at top */}
          <div
            className="h-1 w-full"
            style={{ background: `linear-gradient(90deg, ${teamColor}, ${teamColor}88, transparent)` }}
          />

          {/* Header */}
          <div className="relative px-5 pt-5 pb-4">
            {/* Close button */}
            <button
              aria-label="Close player profile"
              onClick={onClose}
              className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/[.06] text-[var(--color-muted)] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Player info row */}
            <div className="flex items-center gap-4">
              <button
                onClick={goToPlayer}
                className="shrink-0 transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97]"
                aria-label="View full player profile"
              >
                <span
                  className="inline-grid place-items-center overflow-hidden rounded-2xl"
                  style={{
                    width: 68,
                    height: 68,
                    boxShadow: `0 0 0 2px ${teamColor}40, 0 8px 24px -4px ${teamColor}30`,
                  }}
                >
                  {image ? (
                    <img
                      src={image}
                      alt={name}
                      className="h-full w-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                    />
                  ) : null}
                  <User
                    className={`text-[var(--color-muted)] ${image ? 'hidden' : ''}`}
                    style={{ width: 28, height: 28 }}
                  />
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-lg font-bold leading-tight">{name}</h3>
                <div className="mt-1 flex items-center gap-1.5">
                  {teamName && (
                    <span className="inline-flex items-center gap-1 truncate text-xs text-[var(--color-muted)]">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: teamColor }}
                      />
                      {teamName}
                    </span>
                  )}
                  {teamName && position && (
                    <span className="text-[var(--color-muted-dim)]">\u00b7</span>
                  )}
                  {position && (
                    <span
                      className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ background: `${teamColor}18`, color: teamColor }}
                    >
                      {position}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="mx-5 h-px bg-white/[.06]" />

          {/* Body */}
          <div className="overflow-y-auto px-5 py-4" style={{ maxHeight: 'calc(min(85vh, 520px) - 210px)' }}>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-14 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <>
                {/* Quick stats grid - perfectly aligned */}
                <div className="grid grid-cols-3 gap-2.5">
                  <StatChip label="Age" value={data?.age ?? '\u2014'} accent={teamColor} />
                  <StatChip label="Country" value={data?.country ?? '\u2014'} accent={teamColor} />
                  <StatChip label="Height" value={data?.height ?? '\u2014'} accent={teamColor} />
                </div>

                {/* Additional info rows */}
                <div className="mt-3 space-y-2">
                  {data?.shirt != null && (
                    <div className="flex items-center justify-between rounded-xl bg-white/[.03] px-3.5 py-2.5">
                      <span className="text-xs text-[var(--color-muted)]">Shirt number</span>
                      <span className="font-mono text-sm font-bold" style={{ color: teamColor }}>#{data.shirt}</span>
                    </div>
                  )}
                  {data?.status && (
                    <div className="flex items-center justify-between rounded-xl bg-white/[.03] px-3.5 py-2.5">
                      <span className="text-xs text-[var(--color-muted)]">Status</span>
                      <span className="text-xs font-semibold">{data.status}</span>
                    </div>
                  )}
                </div>

                {/* CTA hint */}
                <div className="mt-3 rounded-xl px-3 py-3 text-center">
                  <p className="text-[11px] leading-relaxed text-[var(--color-muted-dim)]">
                    Tap "View Player" for detailed statistics, career history, and market value.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer - fixed at bottom */}
          <div className="border-t border-white/[.05] px-5 py-3.5">
            <button
              onClick={goToPlayer}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
              style={{
                background: `linear-gradient(135deg, ${teamColor}, ${teamColor}cc)`,
                color: '#06070A',
                boxShadow: `0 4px 16px -2px ${teamColor}40`,
              }}
            >
              View Full Profile
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  )
}

/* ========================================================================
   Dot - Lineup player dot with rating and name.
   Fixed alignment: consistent width, centered content, uniform sizing.
   ======================================================================== */
function Dot({ player, rating, onOpen }) {
  const id = key(player)
  const r = sanitizeNumber(rating, null)
  return (
    <button
      type="button"
      onClick={() => id && onOpen(player)}
      disabled={!id}
      className="group flex w-[60px] flex-col items-center gap-1 transition disabled:cursor-default"
    >
      <span
        className="text-[10px] font-bold tabular-nums"
        style={{ color: r == null ? 'var(--color-muted-dim)' : ratingColor(r) }}
      >
        {r == null ? '\u2014' : r.toFixed(1)}
      </span>
      <span className="transition-transform duration-150 group-hover:scale-110 group-active:scale-95">
        <ProfileImage id={id} name={player?.name} small />
      </span>
      <span className="w-full truncate text-center text-[9px] leading-tight text-[var(--color-muted)]">
        {player?.name || ''}
      </span>
    </button>
  )
}

/* ========================================================================
   SubRow - Substitute bench row.
   ======================================================================== */
function SubRow({ player, onOpen }) {
  const id = key(player)
  return (
    <button
      onClick={() => onOpen(player)}
      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150 hover:bg-white/[.04] active:bg-white/[.06]"
    >
      <ProfileImage id={id} small size={28} />
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{player?.name || 'Substitute'}</span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted-dim)]" />
    </button>
  )
}

/* ========================================================================
   Team - Formation grid layout.
   ======================================================================== */
function Team({ team, ratings, onOpen, flip }) {
  const starters = team?.startXI || []
  const subs = team?.subs || []
  return (
    <div>
      <p className="mb-2.5 text-center text-xs font-medium text-[var(--color-muted)]">
        {team?.formation || ''}
      </p>
      <div className="rounded-2xl bg-white/[.03] p-3">
        {starters.length ? (
          <div className={`flex flex-col gap-6 py-2 ${flip ? 'flex-col-reverse' : ''}`}>
            {group(starters).map((row, i) => (
              <div key={i} className="flex justify-around px-1">
                {row.map((p, j) => (
                  <Dot key={key(p) || j} player={p} rating={ratings.get(String(key(p)))} onOpen={onOpen} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-[var(--color-muted)]">No lineup data</p>
        )}
      </div>
      {subs?.length ? (
        <div className="mt-3 space-y-1">
          <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--color-muted-dim)]">
            Substitutes
          </p>
          {[...subs].sort(comparePlayers).map((p, i) => <SubRow key={key(p) || i} player={p} onOpen={onOpen} />)}
        </div>
      ) : null}
    </div>
  )
}

/* ========================================================================
   Lineups - Main export
   ======================================================================== */
export default function Lineups({ lineups, ratings, homeName, awayName }) {
  const [selected, setSelected] = useState(null)
  const map = useMemo(() => new Map(Object.entries(ratings?.byId || {})), [ratings])
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section>
          <h3 className="mb-3 text-sm font-semibold">{homeName}</h3>
          <Team team={lineups?.home} ratings={map} onOpen={setSelected} />
        </section>
        <section>
          <h3 className="mb-3 text-sm font-semibold">{awayName}</h3>
          <Team team={lineups?.away} ratings={map} onOpen={setSelected} flip />
        </section>
      </div>
      <AnimatePresence>
        {selected && <PlayerModal player={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </>
  )
}
