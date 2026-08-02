import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiUser, FiX, FiArrowRight, FiChevronRight,
} from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { sanitizeNumber, ratingColor } from '@/utils/formatters'

const ORDER = { GK: 0, DF: 1, RB: 1, CB: 1, LB: 1, MF: 2, CM: 2, AM: 2, DM: 2, FW: 3, RW: 3, LW: 3, ST: 3 }
const key = (p) => p?.playerId ?? p?.id
const group = (a) => {
  const x = [[], [], [], []]
  ;(a || []).forEach((p) => x[ORDER[p?.pos] ?? 2].push(p))
  return x.filter(Boolean).filter((arr) => arr.length)
}

// Player image: prefer the `playerIcon` field from the Player endpoints,
// fall back to any other image-ish field, and finally to a placeholder avatar.
const playerImageFrom = (data) => {
  if (!data) return ''
  const raw = data?.playerIcon || data?.imageUrl || data?.image || data?.photo || data?.playerImage || data?.imagePath
  if (!raw || typeof raw !== 'string') return ''
  if (/\.(png|jpe?g|webp|gif|svg)$/i.test(raw)) return raw
  return `${raw}.png`
}

function ProfileImage({ id, name, small = false, size }) {
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    if (!id) return
    const c = new AbortController()
    // Use the lightweight /player/profile/:id endpoint — we only need
    // the player icon for display in the lineup grid.
    api.getPlayerProfile(id, c.signal)
      .then((r) => {
        const unwrapped = r?.player || r?.data?.player || r?.data || r?.result || r?.resualt || r
        setProfile(unwrapped)
      })
      .catch(() => {})
    return () => c.abort()
  }, [id])

  const src = playerImageFrom(profile)
  const dim = size ?? (small ? 32 : 56)

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10 ${small ? '' : 'shadow-lg'}`}
      style={{ width: dim, height: dim }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
        />
      ) : null}
      <FiUser
        className={`text-[var(--color-muted)] ${src ? 'hidden' : ''}`}
        style={{ width: dim * 0.45, height: dim * 0.45 }}
      />
    </span>
  )
}

function StatChip({ label, value, accent }) {
  return (
    <div className="rounded-xl bg-white/[.04] px-3 py-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
      <p className="mt-0.5 text-sm font-semibold" style={accent ? { color: accent } : undefined}>{value ?? '—'}</p>
    </div>
  )
}

function PlayerModal({ player, onClose }) {
  const id = key(player)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()

  useEffect(() => {
    if (!id) return
    setLoading(true)
    const c = new AbortController()
    // Use the lightweight profile endpoint for the modal preview —
    // the full details are loaded when the user navigates to /player/:id.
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
  const teamColor = '#12e29a'

  const goToPlayer = () => {
    onClose()
    nav(`/player/${id}`)
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} profile`}
          initial={{ y: 60, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 60, opacity: 0, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="relative w-full max-w-md overflow-hidden rounded-t-3xl border border-white/10 bg-[var(--color-surface)] shadow-2xl sm:rounded-3xl"
        >
          {/* Header with team color accent */}
          <div
            className="relative px-5 pb-5 pt-5"
            style={{
              background: `linear-gradient(135deg, ${teamColor}26, transparent 70%)`,
            }}
          >
            <button
              aria-label="Close player profile"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 rounded-full bg-black/30 p-1.5 text-white/80 backdrop-blur hover:bg-black/50 hover:text-white"
            >
              <FiX className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-4">
              <button onClick={goToPlayer} className="transition hover:scale-105" aria-label="View full player profile">
                <span
                  className="inline-grid place-items-center overflow-hidden rounded-2xl ring-2"
                  style={{ width: 72, height: 72, '--tw-ring-color': teamColor }}
                >
                  {image ? (
                    <img src={image} alt={name} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  ) : null}
                  <FiUser className={`text-[var(--color-muted)] ${image ? 'hidden' : ''}`} style={{ width: 32, height: 32 }} />
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-lg font-semibold">{name}</h3>
                <p className="truncate text-xs text-[var(--color-muted)]">
                  {teamName}{teamName && position ? ' · ' : ''}{position}
                </p>
              </div>
            </div>
          </div>

          {/* Body: profile summary */}
          <div className="max-h-[55vh] overflow-y-auto px-5 pb-5">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-12 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <>
                {/* Quick info */}
                <div className="mb-4 grid grid-cols-3 gap-2">
                  <StatChip label="Age" value={data?.age ?? '—'} />
                  <StatChip label="Country" value={data?.country ?? '—'} />
                  <StatChip label="Status" value={data?.status ?? '—'} />
                </div>

                {/* CTA to full profile */}
                <div className="rounded-xl bg-white/[.03] px-3 py-4 text-center">
                  <p className="text-xs text-[var(--color-muted)]">
                    View full profile for detailed statistics, career history, and more.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer action */}
          <div className="border-t border-white/5 bg-[var(--color-surface-2)]/40 px-5 py-3">
            <button
              onClick={goToPlayer}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition"
              style={{ background: teamColor, color: '#06070A' }}
            >
              View Player
              <FiArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  )
}

function Dot({ player, rating, onOpen }) {
  const id = key(player)
  const r = sanitizeNumber(rating, null)
  return (
    <button
      type="button"
      onClick={() => id && onOpen(player)}
      disabled={!id}
      className="group flex w-14 flex-col items-center gap-1 transition disabled:cursor-default"
    >
      <span className="text-[10px] font-bold" style={{ color: r == null ? 'var(--color-muted)' : ratingColor(r) }}>
        {r == null ? '—' : r.toFixed(1)}
      </span>
      <span className="transition group-hover:scale-110 group-active:scale-95">
        <ProfileImage id={id} name={player?.name} small />
      </span>
      <span className="w-full truncate text-center text-[10px] text-[var(--color-muted)]">{player?.name || ''}</span>
    </button>
  )
}

function SubRow({ player, onOpen }) {
  const id = key(player)
  return (
    <button
      onClick={() => onOpen(player)}
      className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition hover:bg-white/5"
    >
      <ProfileImage id={id} small size={28} />
      <span className="flex-1 text-sm">{player?.name || 'Substitute'}</span>
      <FiChevronRight className="h-3 w-3 text-[var(--color-muted-dim)]" />
    </button>
  )
}

function Team({ team, ratings, onOpen, flip }) {
  const starters = team?.startXI || []
  const subs = team?.subs || []
  return (
    <div>
      <p className="mb-2 text-center text-xs text-[var(--color-muted)]">{team?.formation || ''}</p>
      <div className={`rounded-2xl p-3 ${flip ? 'bg-emerald-500/[.03]' : 'bg-emerald-500/[.06]'}`}>
        {starters.length ? (
          <div className={`flex flex-col gap-5 py-3 ${flip ? 'flex-col-reverse' : ''}`}>
            {group(starters).map((row, i) => (
              <div key={i} className="flex justify-around">
                {row.map((p, j) => (
                  <Dot key={key(p) || j} player={p} rating={ratings.get(String(key(p)))} onOpen={onOpen} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="p-8 text-center text-xs text-[var(--color-muted)]">No lineup data</p>
        )}
      </div>
      {subs?.length ? (
        <div className="mt-3 space-y-1">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--color-muted-dim)]">Substitutes</p>
          {subs.map((p, i) => <SubRow key={key(p) || i} player={p} onOpen={onOpen} />)}
        </div>
      ) : null}
    </div>
  )
}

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
      {selected && <PlayerModal player={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
