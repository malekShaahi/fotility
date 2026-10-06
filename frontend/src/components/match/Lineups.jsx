import { useEffect, useMemo, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  User, X, ArrowRight, ChevronRight, ArrowDown, ArrowUp,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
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
const finiteOrNull = (v) => (v == null ? null : Number(v))

const comparePlayers = (a, b) => {
  const ax = finiteOrNull(a?.x)
  const bx = finiteOrNull(b?.x)
  const aHasX = ax != null && Number.isFinite(ax)
  const bHasX = bx != null && Number.isFinite(bx)
  if (aHasX !== bHasX) return aHasX ? -1 : 1
  if (aHasX && ax !== bx) return ax - bx

  const an = finiteOrNull(a?.num)
  const bn = finiteOrNull(b?.num)
  const aHasNum = an != null && Number.isFinite(an) && an > 0
  const bHasNum = bn != null && Number.isFinite(bn) && bn > 0
  if (aHasNum !== bHasNum) return aHasNum ? -1 : 1
  if (aHasNum && an !== bn) return an - bn

  const aname = a?.name || ''
  const bname = b?.name || ''
  if (aname !== bname) return aname.localeCompare(bname)

  return String(key(a)).localeCompare(String(key(b)))
}

/**
 * Sort a single formation row.  When the backend supplies pitch coordinates
 * (x) we sort by them; otherwise the row keeps the source order, which for
 * FotMob lineups is the formation order (GK first, then each line in
 * order) — that preserves the intended left/right positions instead of
 * shuffling players by shirt number or alphabetically.
 */
const sortRow = (row) => {
  if (!row?.length) return row
  // NOTE: Number(null) === 0 is finite, so null coordinates must be
  // excluded explicitly before the isFinite check.
  const hasCoords = row.some((p) => p?.x != null && Number.isFinite(Number(p.x)))
  return hasCoords ? [...row].sort(comparePlayers) : [...row]
}

const group = (a) => {
  const buckets = [[], [], [], []]
  ;(a || []).forEach((p) => buckets[ORDER[p?.pos] ?? 2].push(p))
  return buckets
    .filter((arr) => arr.length)
    .map((row) => [...row].sort(comparePlayers))
}

/**
 * Build the pitch rows for a starting XI.
 *
 * Preferred path: the mapper assigns every starter a `row` derived from the
 * team's actual formation string ("4-1-4-1" -> GK / 4 / 1 / 4 / 1), so the
 * rendered lines always match the announced formation.  When `row` is not
 * available (degraded payloads) we fall back to grouping by position bucket.
 */
const buildRows = (starters) => {
  const arr = starters || []
  if (!arr.length) return []
  // NOTE: Number(null) === 0 is finite, so an explicit null check is required.
  const rowsUsable = arr.length > 0 && arr.every((p) => p?.row != null && Number.isFinite(Number(p.row)))
  if (rowsUsable) {
    const maxRow = Math.max(...arr.map((p) => Number(p.row)))
    const rows = Array.from({ length: maxRow + 1 }, () => [])
    arr.forEach((p) => {
      const r = Number(p.row)
      if (r >= 0 && r <= maxRow) rows[r].push(p)
    })
    return rows.filter((r) => r.length).map(sortRow)
  }
  return group(arr)
}

const playerImageFrom = (data) => {
  if (!data) return ''
  const raw = data?.playerIcon || data?.imageUrl || data?.image || data?.photo || data?.playerImage || data?.imagePath
  if (!raw || typeof raw !== 'string') return ''
  if (/(\.(?:png|jpe?g|webp|gif|svg))$/i.test(raw)) return raw
  return `${raw}.png`
}

const ensureHex = (c) => (c && c.startsWith('#') ? c : c ? `#${c}` : '#30d158')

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
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-white)_6%,transparent)] ring-1 ring-white/10 ${small ? '' : 'shadow-lg'}`}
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
    <div className="flex flex-col items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--color-white)_5%,transparent)] px-3 py-2.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">{label}</p>
      <p className="mt-0.5 text-sm font-bold" style={accent ? { color: accent } : undefined}>{value ?? '\u2014'}</p>
    </div>
  )
}

/* ========================================================================
   PlayerModal - Redesigned for perfect alignment, smooth animations,
   edge-clipping prevention, and visual consistency.
   ======================================================================== */
function PlayerModal({ player, onClose }) {
  const { language, t } = useLanguage()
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

  const name = getLocalizedName(
    { name: data?.name || data?.playerName || player?.name, nameFa: data?.nameFa || player?.nameFa },
    language,
  ) || t('lineups.player')
  const teamName = data?.team || data?.teamName || player?.primaryTeamName || ''
  const position = data?.position?.label || player?.pos || ''
  const image = playerImageFrom(data)
  const teamColors = data?.primaryTeam?.teamColors || {}
  const teamColor = ensureHex(teamColors.color || '#30d158')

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
              aria-label={t('match.closePlayerProfile')}
              onClick={onClose}
              className="absolute end-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-[color-mix(in_srgb,var(--color-white)_7%,transparent)] text-[var(--color-muted)] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Player info row */}
            <div className="flex items-center gap-4">
              <button
                onClick={goToPlayer}
                className="shrink-0 transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97]"
                {...{["aria-label"]: t("lineups.viewPlayer")}}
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
                    <span aria-hidden="true" className="text-[var(--color-muted-dim)]">{'\u00b7'}</span>
                  )}
                  {position && (
                    <span
                      className="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold"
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
          <div className="mx-5 h-px bg-[color-mix(in_srgb,var(--color-white)_7%,transparent)]" />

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
                  <StatChip label={t('match.age')} value={data?.age ?? '\u2014'} accent={teamColor} />
                  <StatChip label={t('match.country')} value={data?.country ?? '\u2014'} accent={teamColor} />
                  <StatChip label={t('match.height')} value={data?.height ?? '\u2014'} accent={teamColor} />
                </div>

                {/* Additional info rows */}
                <div className="mt-3 space-y-2">
                  {data?.shirt != null && (
                    <div className="flex items-center justify-between rounded-xl bg-[color-mix(in_srgb,var(--color-white)_4%,transparent)] px-3.5 py-2.5">
                      <span className="text-xs text-[var(--color-muted)]">{t('match.shirtNumber')}</span>
                      <span className="font-mono text-sm font-bold" style={{ color: teamColor }}>#{data.shirt}</span>
                    </div>
                  )}
                  {data?.status && (
                    <div className="flex items-center justify-between rounded-xl bg-[color-mix(in_srgb,var(--color-white)_4%,transparent)] px-3.5 py-2.5">
                      <span className="text-xs text-[var(--color-muted)]">{t('match.status')}</span>
                      <span className="text-xs font-semibold">{data.status}</span>
                    </div>
                  )}
                </div>

                {/* CTA hint */}
                <div className="mt-3 rounded-xl px-3 py-3 text-center">
                  <p className="text-xs leading-relaxed text-[var(--color-muted-dim)]">
                    {t('lineups.tapViewPlayer')}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer - fixed at bottom */}
          <div className="border-t border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] px-5 py-3.5">
            <button
              onClick={goToPlayer}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
              style={{
                background: `linear-gradient(135deg, ${teamColor}, ${teamColor}cc)`,
                color: '#06070A',
                boxShadow: `0 4px 16px -2px ${teamColor}40`,
              }}
            >
              {t('match.viewFullProfile')}
              <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  )
}

/* ========================================================================
   SubBadge - Minute pill shown on the pitch for substitutions.
   dir "out" (red, player went off) or "in" (green, player came on).
   ======================================================================== */
function SubBadge({ minute, dir }) {
  if (!minute) return null
  const isIn = dir === 'in'
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-[2px] text-[8px] font-bold leading-none tabular-nums"
      style={{
        background: isIn ? 'rgba(48,209,88,.14)' : 'rgba(255,69,58,.14)',
        color: isIn ? 'var(--color-emerald)' : 'var(--color-red)',
      }}
    >
      {isIn ? <ArrowUp style={{ width: 8, height: 8 }} strokeWidth={3} /> : <ArrowDown style={{ width: 8, height: 8 }} strokeWidth={3} />}
      {minute}
    </span>
  )
}

/* ========================================================================
   Dot - Lineup player dot with rating and name.
   Fixed alignment: consistent width, centered content, uniform sizing.
   `offMinute` marks a starter that was substituted (red badge); the
   replacement is rendered right underneath by the Team component.
   ======================================================================== */
function Dot({ player, rating, onOpen, offMinute, onMinute }) {
  const { language } = useLanguage()
  const id = key(player)
  const r = sanitizeNumber(rating, null)
  const displayName = getLocalizedName({ name: player?.name, nameFa: player?.nameFa }, language)
  return (
    <button
      type="button"
      onClick={() => id && onOpen(player)}
      disabled={!id}
      className="group flex w-[60px] flex-col items-center gap-1 transition disabled:cursor-default"
    >
      {offMinute || onMinute ? <SubBadge minute={offMinute || onMinute} dir={offMinute ? 'out' : 'in'} /> : null}
      <span
        className="text-xs font-bold tabular-nums"
        style={{ color: r == null ? 'var(--color-muted-dim)' : ratingColor(r) }}
      >
        {r == null ? '\u2014' : r.toFixed(1)}
      </span>
      <span className="transition-transform duration-150 group-hover:scale-110 group-active:scale-95">
        <ProfileImage id={id} name={player?.name} small />
      </span>
      <span className="flex w-full items-center justify-center gap-0.5 text-xs leading-tight text-[var(--color-muted)]">
        {player?.num != null && (
          <span className="font-semibold tabular-nums text-[var(--color-muted-dim)]">{player.num}</span>
        )}
        <span className="truncate">{displayName || ''}</span>
      </span>
    </button>
  )
}

/* ========================================================================
   SubInIndicator - Compact replacement indicator shown beneath a
   substituted-out starter on the pitch.  Displays only the sub-in arrow,
   minute, and sub name — no full avatar/rating dot.
   ======================================================================== */
function SubInIndicator({ subEvent, onOpen }) {
  const sub = subEvent?.in
  if (!sub) return null
  return (
    <button
      type="button"
      onClick={() => sub.id && onOpen({ id: sub.id, name: sub.surname || sub.name, num: sub.num })}
      className="mt-0.5 flex flex-col items-center border-t border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] pt-1 transition-opacity hover:opacity-80"
    >
      <SubBadge minute={subEvent.minute} dir="in" />
      <span className="mt-0.5 max-w-[60px] truncate text-center text-[8px] leading-tight text-[var(--color-emerald)]">
        {sub.surname || sub.name || ''}
      </span>
    </button>
  )
}

/* ========================================================================
   SubRow - Substitute bench row.
   Shows the shirt number, name, the minute the player came on (green),
   the starter they replaced and — when the sub took part in the match —
   their FotMob rating.
   ======================================================================== */
function SubRow({ player, onOpen, rating, subEvent }) {
  const { language, t } = useLanguage()
  const id = key(player)
  const r = sanitizeNumber(rating, null)
  const displayName = getLocalizedName({ name: player?.fullName || player?.name, nameFa: player?.nameFa }, language)
  return (
    <button
      onClick={() => onOpen(player)}
      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--color-white)_5%,transparent)] active:bg-[color-mix(in_srgb,var(--color-white)_7%,transparent)]"
    >
      <ProfileImage id={id} small size={28} />
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
        {player?.num != null && (
          <span className="me-1 font-semibold tabular-nums text-xs text-[var(--color-muted-dim)]">{player.num}</span>
        )}
        {displayName || t('match.bench')}
      </span>
      {subEvent?.out?.surname ? (
        <span className="hidden shrink-0 text-xs text-[var(--color-muted-dim)] sm:inline">
          {t('match.for')} {subEvent.out.surname}
        </span>
      ) : null}
      {subEvent?.minute ? <SubBadge minute={subEvent.minute} dir="in" /> : null}
      {r != null ? (
        <span
          className="w-7 shrink-0 text-right text-[12px] font-bold tabular-nums"
          style={{ color: ratingColor(r) }}
        >
          {r.toFixed(1)}
        </span>
      ) : (
        <span className="w-7 shrink-0" />
      )}
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted-dim)] rtl:-scale-x-100" />
    </button>
  )
}

/* ========================================================================
   Team - Formation grid layout.
   Rows follow the team's actual formation; substituted starters carry a
   red badge with their off-minute and a compact SubInIndicator beneath
   them (green arrow + minute + name only — no full avatar/rating dot).
   The bench is split into the substitutes that took part and the unused ones.
   ======================================================================== */
function Team({ team, ratings, onOpen, flip }) {
  const { t } = useLanguage()
  const starters = team?.startXI || []
  const subs = team?.subs || []
  const subsUsed = team?.subsUsed || []

  // outgoing starter id -> substitution event
  const subByOutId = useMemo(() => {
    const m = new Map()
    subsUsed.forEach((s) => {
      if (s?.out?.id != null) m.set(String(s.out.id), s)
    })
    return m
  }, [subsUsed])

  // incoming sub id -> substitution event
  const subByInId = useMemo(() => {
    const m = new Map()
    subsUsed.forEach((s) => {
      if (s?.in?.id != null) m.set(String(s.in.id), s)
    })
    return m
  }, [subsUsed])

  const rows = useMemo(() => buildRows(starters), [starters])

  const { usedSubs, benchSubs } = useMemo(() => {
    const used = []
    const bench = []
    subs.forEach((p) => {
      if (subByInId.has(String(key(p)))) used.push(p)
      else bench.push(p)
    })
    used.sort((a, b) => {
      const ma = subByInId.get(String(key(a)))?.sortMinute ?? 0
      const mb = subByInId.get(String(key(b)))?.sortMinute ?? 0
      return ma - mb
    })
    return { usedSubs: used, benchSubs: bench }
  }, [subs, subByInId])

  return (
    <div>
      <p className="mb-2.5 text-center text-xs font-medium text-[var(--color-muted)]">
        {team?.formation || ''}
      </p>
      <div className="rounded-2xl bg-[color-mix(in_srgb,var(--color-white)_4%,transparent)] p-3">
        {starters.length ? (
          <div className={`flex flex-col gap-6 py-2 ${flip ? 'flex-col-reverse' : ''}`}>
            {rows.map((row, i) => (
              <div key={i} className="flex items-start justify-around px-1">
                {row.map((p, j) => {
                  const subEvent = subByOutId.get(String(key(p)))
                  return (
                    <div key={key(p) || j} className="flex flex-col items-center">
                      <Dot
                        player={p}
                        rating={ratings.get(String(key(p)))}
                        onOpen={onOpen}
                        offMinute={subEvent?.minute}
                      />
                      {subEvent?.in ? (
                        <SubInIndicator
                          subEvent={subEvent}
                          onOpen={onOpen}
                        />
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-[var(--color-muted)]">{t('match.noLineup')}</p>
        )}
      </div>
      {subs?.length ? (
        <div className="mt-3 space-y-1">
          <p className="mb-1.5 px-1 text-xs font-semibold uppercase tracking-[.15em] text-[var(--color-muted-dim)]">
            {t('match.substitutes')}
          </p>
          {usedSubs.map((p, i) => (
            <SubRow
              key={key(p) || `used-${i}`}
              player={p}
              onOpen={onOpen}
              rating={ratings.get(String(key(p)))}
              subEvent={subByInId.get(String(key(p)))}
            />
          ))}
          {usedSubs.length > 0 && benchSubs.length > 0 ? (
            <p className="mb-1.5 mt-3 px-1 text-xs font-semibold uppercase tracking-[.15em] text-[var(--color-muted-dim)]">
              {t('match.bench')}
            </p>
          ) : null}
          {benchSubs.map((p, i) => (
            <SubRow key={key(p) || `bench-${i}`} player={p} onOpen={onOpen} />
          ))}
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
