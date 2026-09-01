import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, User, UserPlus, UserX, Calendar, Flag,
  TrendingUp, Activity, Award, BarChart2, Clock,
  DollarSign, Info, Grid3x3, ChevronRight, Home, Shield,
  Loader,
} from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import TeamLogo from '@/components/ui/TeamLogo'
import MarketValueChart from '@/components/player/MarketValueChart'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import useGamification from '@/hooks/useGamification'
import { sanitizeNumber, ratingColor, formatKickoffFull } from '@/utils/formatters'

const unwrap = (d) => d?.player || d?.data?.player || d?.data || d?.result || d?.resualt || d
const first = (o, ...keys) => keys.map((k) => o?.[k]).find((v) => v !== undefined && v !== null && v !== '')

// Player images come from the `playerIcon` field on the Player endpoint.
const playerImageFrom = (p) => {
  const raw = p?.playerIcon || p?.imageUrl || p?.image || p?.photo || p?.playerImage
  if (!raw || typeof raw !== 'string') return ''
  if (/\.(png|jpe?g|webp|gif|svg)$/i.test(raw)) return raw
  return `${raw}.png`
}

// Read $date-style or raw ISO date strings safely.
const readDate = (d) => {
  if (!d) return ''
  if (typeof d === 'string') return d
  if (d.$date) return d.$date
  if (d.utcTime?.$date) return d.utcTime.$date
  if (d.utcTime) return d.utcTime
  return ''
}

const formatDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })
}

const yearOf = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return String(d.getFullYear())
}

const formatMoney = (value, currency = 'EUR') => {
  if (value == null || !Number.isFinite(Number(value))) return '—'
  const n = Number(value)
  const symbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : ''
  if (n >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${symbol}${(n / 1_000).toFixed(0)}k`
  return `${symbol}${n}`
}

// Calculate luminance to pick a readable text color on top of a team color.
const readableTextOn = (hex) => {
  if (!hex || typeof hex !== 'string') return '#06070A'
  const m = hex.replace('#', '')
  if (m.length !== 6) return '#06070A'
  const r = parseInt(m.slice(0, 2), 16) / 255
  const g = parseInt(m.slice(2, 4), 16) / 255
  const b = parseInt(m.slice(4, 6), 16) / 255
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#06070A' : '#ffffff'
}

const ensureHex = (c) => (c && c.startsWith('#') ? c : c ? `#${c}` : '#12e29a')

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="skeleton h-6 w-24 rounded" />
      <div className="skeleton h-64 rounded-3xl" />
      <div className="skeleton h-48 rounded-3xl" />
      <div className="skeleton h-48 rounded-3xl" />
    </div>
  )
}

function StatTile({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[.025] p-4">
      <div className="mb-2 flex items-center gap-2 text-[var(--color-muted)]">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <span className="text-[10px] font-semibold uppercase tracking-[.12em]">{label}</span>
      </div>
      <p className="font-display text-lg font-semibold" style={accent ? { color: accent } : undefined}>{value ?? '—'}</p>
    </div>
  )
}

function SectionCard({ icon: Icon, title, action, children, accent }) {
  return (
    <GlassCard className="p-5 sm:p-6" tilt={false}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon && (
            <span
              className="grid h-7 w-7 place-items-center rounded-lg"
              style={{
                background: accent ? `${accent}1a` : 'var(--color-primary-a8)',
                color: accent || 'var(--color-emerald)',
              }}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
          )}
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </GlassCard>
  )
}

function MiniBarChart({ data, accent }) {
  const { t } = useLanguage()
  if (!data || data.length === 0) return <p className="text-sm text-[var(--color-muted)]">{t('player.noData')}</p>
  const values = data.map((d) => (Number.isFinite(Number(d.value)) ? Number(d.value) : 0))
  const max = Math.max(...values, 1)
  return (
    <div className="flex h-32 items-end gap-1.5">
      {data.slice(-18).map((d, i) => {
        const v = Number.isFinite(Number(d.value)) ? Number(d.value) : 0
        return (
          <div key={i} className="group relative flex-1">
            <div
              className="w-full rounded-t-md transition-all hover:opacity-80"
              style={{
                height: `${Math.max(4, (v / max) * 100)}%`,
                background: accent || 'var(--color-emerald)',
                minHeight: 4,
              }}
            />
            <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-black/80 px-2 py-1 text-[10px] text-white group-hover:block">
              {formatMoney(d.value)} · {formatDate(readDate(d.date))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ========================================================================
   FotMob-inspired Player Stats Chart
   SVG radar chart + animated horizontal stat bars
   ======================================================================== */
function PlayerStatsChart({ stats, accent }) {
  // Normalize stat values for the radar chart (0–1 scale based on max).
  const numericStats = stats.filter((s) => s.value != null && Number.isFinite(Number(s.value)))
  const maxVal = Math.max(...numericStats.map((s) => Number(s.value) || 0), 1)

  // Pick up to 8 stats for the radar (prioritize common football stats).
  const priority = ['Rating', 'Goals', 'Assists', 'Appearances', 'Minutes played', 'Shots', 'Passes', 'Tackles', 'Interceptions', 'Dribbles', 'Fouls', 'Offsides', 'Yellow cards', 'Red cards']
  const sorted = [...stats].sort((a, b) => {
    const ai = priority.indexOf(a.title)
    const bi = priority.indexOf(b.title)
    if (ai !== -1 && bi !== -1) return ai - bi
    if (ai !== -1) return -1
    if (bi !== -1) return 1
    return 0
  })
  const radarStats = sorted.slice(0, 8)
  const showRadar = radarStats.length >= 5

  // ---- SVG Radar helpers ----
  const radarSize = 260
  const center = radarSize / 2
  const radius = radarSize / 2 - 40
  const angleStep = (2 * Math.PI) / radarStats.length
  const polarToCart = (angle, r) => ({
    x: center + r * Math.cos(angle - Math.PI / 2),
    y: center + r * Math.sin(angle - Math.PI / 2),
  })

  // Grid rings (4 levels: 25%, 50%, 75%, 100%)
  const rings = [0.25, 0.5, 0.75, 1]

  // Data polygon points
  const dataPoints = radarStats.map((s, i) => {
    const norm = Math.max(0, Math.min(1, (Number(s.value) || 0) / maxVal))
    return polarToCart(i * angleStep, radius * norm)
  })
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ') + 'Z'

  // Label positions (slightly outside the outer ring)
  const labelPositions = radarStats.map((s, i) => {
    const p = polarToCart(i * angleStep, radius + 20)
    const angleDeg = (i * angleStep * 180) / Math.PI - 90
    return { ...p, angleDeg, stat: s }
  })

  return (
    <div className="space-y-6">
      {/* ---- Radar Chart ---- */}
      {showRadar && (
        <div className="flex justify-center">
          <div className="relative" style={{ width: radarSize, height: radarSize }}>
            <svg
              viewBox={`0 0 ${radarSize} ${radarSize}`}
              className="w-full h-full"
              style={{ filter: 'drop-shadow(0 0 24px var(--color-primary-a8))' }}
            >
              {/* Grid rings */}
              {rings.map((r) => {
                const pts = radarStats.map((_, i) => {
                  const p = polarToCart(i * angleStep, radius * r)
                  return `${p.x.toFixed(2)},${p.y.toFixed(2)}`
                }).join(' ')
                return (
                  <polygon
                    key={r}
                    points={pts}
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="1"
                  />
                )
              })}

              {/* Axis lines from center to each vertex */}
              {radarStats.map((_, i) => {
                const p = polarToCart(i * angleStep, radius)
                return (
                  <line
                    key={i}
                    x1={center}
                    y1={center}
                    x2={p.x.toFixed(2)}
                    y2={p.y.toFixed(2)}
                    stroke="rgba(255,255,255,0.04)"
                    strokeWidth="1"
                  />
                )
              })}

              {/* Data fill — animated */}
              <path
                d={dataPath}
                fill={`${accent || 'var(--color-emerald)'}20`}
                stroke={accent || 'var(--color-emerald)'}
                strokeWidth="2"
                strokeLinejoin="round"
                style={{
                  opacity: 0,
                  animation: 'statsFadeIn 0.6s ease-out 0.2s forwards',
                }}
              />

              {/* Data points (dots) */}
              {dataPoints.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x.toFixed(2)}
                  cy={p.y.toFixed(2)}
                  r="3.5"
                  fill={accent || 'var(--color-emerald)'}
                  stroke="var(--color-surface)"
                  strokeWidth="2"
                  style={{
                    opacity: 0,
                    animation: `statsFadeIn 0.4s ease-out ${0.3 + i * 0.06}s forwards`,
                  }}
                />
              ))}

              {/* Labels */}
              {labelPositions.map((lp, i) => {
                const isLeft = lp.x < center - 10
                const isRight = lp.x > center + 10
                const anchor = isLeft ? 'end' : isRight ? 'start' : 'middle'
                const dx = isLeft ? -6 : isRight ? 6 : 0
                const dy = lp.y < center - 10 ? -4 : lp.y > center + 10 ? 12 : 4
                return (
                  <g
                    key={i}
                    style={{
                      opacity: 0,
                      animation: `statsFadeIn 0.3s ease-out ${0.15 + i * 0.05}s forwards`,
                    }}
                  >
                    <text
                      x={lp.x + dx}
                      y={lp.y + dy}
                      textAnchor={anchor}
                      className="fill-[var(--color-muted)]"
                      style={{ fontSize: '10px', fontWeight: 600 }}
                    >
                      {lp.stat.title}
                    </text>
                    <text
                      x={lp.x + dx}
                      y={lp.y + dy + 13}
                      textAnchor={anchor}
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        fill: accent || 'var(--color-emerald)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {lp.stat.value ?? '—'}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      )}

      {/* ---- Stat Bars (all stats) ---- */}
      <div className="space-y-2.5">
        {sorted.map((s, i) => {
          const numVal = Number(s.value)
          const isValid = Number.isFinite(numVal) && numVal > 0
          const pct = isValid ? Math.max(3, (numVal / maxVal) * 100) : 0
          return (
            <div
              key={s?.localizedTitleId || i}
              className="group"
              style={{
                opacity: 0,
                animation: `statsSlideIn 0.4s ease-out ${showRadar ? 0.5 + i * 0.04 : i * 0.04}s forwards`,
              }}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--color-muted)]">{s?.title || '—'}</span>
                <span
                  className="font-mono text-xs font-bold"
                  style={{ color: accent || 'var(--color-emerald)' }}
                >
                  {s?.value ?? '—'}
                </span>
              </div>
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[.06]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out"
                  style={{
                    width: `${pct}%`,
                    background: isValid
                      ? `linear-gradient(90deg, ${accent || 'var(--color-emerald)'}, ${accent || 'var(--color-emerald)'}88)`
                      : 'transparent',
                    transitionDelay: `${showRadar ? 0.6 + i * 0.04 : 0.1 + i * 0.04}s`,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function RecentMatchCard({ m, onClick, accent }) {
  const { t } = useLanguage()
  const id = m?.id
  const date = readDate(m?.matchDate)
  const rating = sanitizeNumber(m?.ratingProps?.rating, null)
  const r = rating && rating > 0 ? rating : null
  return (
    <button
      disabled={!id}
      onClick={() => id && onClick(id)}
      className="flex w-full items-center gap-3 rounded-xl bg-white/[.03] px-3 py-2.5 text-left transition hover:bg-white/[.06] disabled:opacity-60"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{m?.leagueName || t('player.match')}</p>
        <p className="truncate text-xs text-[var(--color-muted)]">
          {date ? formatKickoffFull(date) : '—'}
          {m?.minutesPlayed != null ? ` · ${m.minutesPlayed}'` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-white/5 px-2 py-1 font-mono text-xs font-semibold">
          {m?.homeScore != null && m?.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '—'}
        </span>
        {r != null && (
          <span
            className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
            style={{ color: ratingColor(r), background: `${ratingColor(r)}15` }}
          >
            {r.toFixed(1)}
          </span>
        )}
        <ChevronRight className="h-3 w-3 text-[var(--color-muted-dim)] rtl:-scale-x-100" style={{ color: accent }} />
      </div>
    </button>
  )
}

function CareerTable({ entries }) {
  const { t } = useLanguage()
  if (!entries || entries.length === 0) return <p className="text-sm text-[var(--color-muted)]">{t('player.noCareerHistory')}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-white/5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
            <th className="py-2 pr-3 font-semibold">{t('player.team')}</th>
            <th className="px-3 py-2 font-semibold">{t('player.period')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('player.apps')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('player.goals')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('player.assists')}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => {
            const start = readDate(e?.startDate)
            const end = e?.active ? t('common.present') : readDate(e?.endDate)
            const period = [yearOf(start), end === t('common.present') ? t('common.present') : yearOf(end)]
              .filter(Boolean).join('–')
            return (
              <tr key={i} className="border-b border-white/[.03] last:border-0">
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{e?.team || '—'}</span>
                    {e?.active && (
                      <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--color-emerald)]">
                        {t('common.active')}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-[var(--color-muted)]">{period || '—'}</td>
                <td className="px-3 py-2 text-right font-mono">{e?.appearances != null ? String(e.appearances) : '—'}</td>
                <td className="px-3 py-2 text-right font-mono">{e?.goals != null ? String(e.goals) : '—'}</td>
                <td className="px-3 py-2 text-right font-mono">{e?.assists != null ? String(e.assists) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function PlayerDetails() {
  const { language, t } = useLanguage()
  const { id } = useParams()
  const { loggedIn, refresh, isPlayerFollowed } = useAuth()
  const { reportActivity } = useGamification()
  const nav = useNavigate()
  const [player, setPlayer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Local override for optimistic UI – null means "defer to AuthContext"
  const [optimisticFollowing, setOptimisticFollowing] = useState(null)

  // Report player_view activity to backend for challenge tracking.
  // Fire-and-forget — does not block the page or affect error state.
  const activityReported = useRef(false)
  useEffect(() => {
    if (!loggedIn || !id || activityReported.current) return
    activityReported.current = true
    reportActivity({ type: 'player_view', targetId: Number(id) }).catch(() => {})
  }, [loggedIn, id, reportActivity])

  useEffect(() => {
    const c = new AbortController()
    setLoading(true); setError(''); setOptimisticFollowing(null)
    api.getPlayer(id, c.signal)
      .then((d) => setPlayer(unwrap(d)))
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message || 'Unable to load player.') })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [id])

  const follow = async () => {
    if (!loggedIn) return
    setBusy(true); setError('')
    // Determine current state from AuthContext (source of truth) or optimistic override
    const wasFollowing = optimisticFollowing !== null ? optimisticFollowing : isPlayerFollowed(id)
    // Optimistic update – flip immediately
    setOptimisticFollowing(!wasFollowing)
    try {
      await (wasFollowing ? api.unfollowPlayer(id) : api.followPlayer(id))
      // Success – refresh AuthContext so Profile page & other components stay in sync
      refresh().catch(() => {})
    } catch (e) {
      // Rollback on failure
      setOptimisticFollowing(wasFollowing)
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // ----- Derived data -----
  const teamColors = player?.primaryTeam?.teamColors || {}
  const primary = ensureHex(teamColors.color || '#12e29a')
  const alternate = ensureHex(teamColors.colorAlternate || primary)
  const awayAlt = ensureHex(teamColors.colorAwayAlternate || alternate)
  const onPrimary = readableTextOn(primary)

  const name = getLocalizedName({ name: first(player, 'name', 'playerName', 'fullName'), nameFa: player?.nameFa }, language) || t('common.unknownPlayer', t('player.unknownPlayer', 'Unknown player'))
  const image = playerImageFrom(player)
  // Follow state: optimistic override takes priority, otherwise check AuthContext
  const following = optimisticFollowing !== null ? optimisticFollowing : isPlayerFollowed(id)

  const info = player?.playerInformation || []
  const infoMap = useMemo(() => {
    const m = {}
    info.forEach((i) => {
      if (!i) return
      const key = (i.translationKey || i.title || '').toLowerCase()
      const value = i.value?.fallback ?? (i.value?.numberValue != null ? i.value.numberValue : i.value?.key)
      m[key] = { title: i.title, value, raw: i.value }
    })
    return m
  }, [info])

  const height = infoMap.height_sentencecase?.value
  const shirt = infoMap.shirt?.value
  const age = infoMap.age_sentencecase?.value
  const preferredFoot = infoMap.preferred_foot?.value
  const country = infoMap.country_sentencecase?.value
  const marketValue = infoMap.transfer_value?.value

  const birthDate = readDate(player?.birthDate)
  const positionDesc = player?.positionDescription || {}
  const primaryPosition = positionDesc.primaryPosition?.label || ''
  const positions = positionDesc.positions || []
  const mainLeague = player?.mainLeague || {}
  const mainLeagueStats = mainLeague.stats || []
  const recentMatches = player?.recentMatches || []
  const marketValues = player?.marketValues?.values || []
  const statSeasons = player?.statSeasons || []
  const careerItems = player?.careerHistory?.careerItems || {}
  const seniorCareer = careerItems.senior || {}
  const nationalCareer = careerItems['national team'] || {}
  const seniorTeamEntries = seniorCareer.teamEntries || []
  const nationalTeamEntries = nationalCareer.teamEntries || []
  const seniorSeasons = seniorCareer.seasonEntries || []

  const teamName = player?.primaryTeam?.teamName || first(player, 'teamName') || player?.team?.name || ''
  const teamId = player?.primaryTeam?.teamId || player?.primaryTeam?.id || player?.teamId || player?.team?.id || ''
  const teamLogo = teamId ? `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}.png` : (player?.primaryTeam?.teamLogo || '')
  const onLoan = player?.primaryTeam?.onLoan

  if (loading) return <Skeleton />
  if (error || !player) {
    return (
      <GlassCard className="p-10 text-center" tilt={false}>
        <User className="mx-auto mb-3 text-3xl text-[var(--color-muted)]" />
        <p className="text-sm text-[var(--color-muted)]">{error || t('player.notFound')}</p>
        <Link to="/search" className="mt-4 inline-block text-sm font-semibold text-[var(--color-emerald)] hover:underline">
          {t('player.searchPlayers')}
        </Link>
      </GlassCard>
    )
  }

  return (
    <div
      className="mx-auto max-w-4xl space-y-5"
      style={{
        // Expose team colors as CSS variables for any descendant that wants them.
        '--team-primary': primary,
        '--team-alternate': alternate,
        '--team-away-alt': awayAlt,
      }}
    >
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? nav(-1) : nav('/search'))}
        className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-white"
      >
        <ArrowLeft className="rtl:-scale-x-100" /> {t('common.back')}
      </button>

      {/* ============= HEADER ============= */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <GlassCard className="overflow-hidden p-0" tilt={false}>
          {/* Team-colored banner */}
          <div
            className="relative px-5 py-6 sm:px-7 sm:py-7"
            style={{
              background: `linear-gradient(120deg, ${primary} 0%, ${primary}cc 30%, ${alternate}66 65%, transparent 100%)`,
            }}
          >
            {/* Decorative pattern */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage: `radial-gradient(circle at 20% 50%, ${awayAlt}55 0%, transparent 40%)`,
              }}
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div
                className="shrink-0 overflow-hidden rounded-2xl bg-white/10 shadow-xl ring-2"
                style={{ '--tw-ring-color': 'rgba(255,255,255,.4)' }}
              >
                {image ? (
                  <img src={image} alt={name} className="h-16 w-16 object-cover sm:h-28 sm:w-28" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                ) : null}
                {!image && (
                  <span className="grid h-16 w-16 place-items-center text-2xl text-white/80 sm:h-28 sm:w-28 sm:text-3xl">
                    <User />
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[.18em]"
                    style={{ color: onPrimary === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(6,7,10,.7)' }}
                  >
                    {t('player.profile')}
                  </p>
                  {player?.status && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase"
                      style={{
                        background: onPrimary === '#ffffff' ? 'rgba(255,255,255,.18)' : 'rgba(6,7,10,.12)',
                        color: onPrimary,
                      }}
                    >
                      {player.status}
                    </span>
                  )}
                </div>
                <h1
                  className="mt-1 break-words font-display text-2xl font-bold leading-tight sm:text-4xl"
                  style={{ color: onPrimary }}
                >
                  {name}
                </h1>
                <p
                  className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
                  style={{ color: onPrimary === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(6,7,10,.7)' }}
                >
                  {teamName && <span className="inline-flex items-center gap-1"><Home className="h-3.5 w-3.5" />{teamName}{onLoan && <em className="text-[10px] not-italic opacity-80">{t('player.onLoan')}</em>}</span>}
                  {primaryPosition && <span className="inline-flex items-center gap-1"><Grid3x3 className="h-3.5 w-3.5" />{primaryPosition}</span>}
                  {shirt != null && <span className="inline-flex items-center gap-1"><Award className="h-3.5 w-3.5" />#{shirt}</span>}
                </p>
              </div>
              {loggedIn && (
                <button
                  onClick={follow}
                  disabled={busy}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 sm:w-auto"
                  style={{
                    background: onPrimary === '#ffffff' ? 'rgba(6,7,10,.85)' : 'rgba(255,255,255,.92)',
                    color: primary,
                  }}
                >
                  {busy ? <Loader className="h-4 w-4 animate-spin" /> : following ? <UserX /> : <UserPlus />}
                  {busy ? t('common.saving') : following ? t('common.following') : t('common.follow')}
                </button>
              )}
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* ============= QUICK STAT TILES ============= */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={Calendar} label={t('player.age')} value={age ?? '—'} accent={primary} />
        <StatTile icon={Flag} label={t('player.country')} value={country ?? '—'} accent={primary} />
        <StatTile icon={Activity} label={t('player.height')} value={height ?? '—'} accent={primary} />
        <StatTile icon={Activity} label={t('player.preferredFoot')} value={preferredFoot ?? '—'} accent={primary} />
      </div>

      {/* ============= BASIC INFORMATION ============= */}
      <SectionCard icon={Info} title={t('player.basicInfo')} accent={primary}>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [t('player.fullName'), name],
            [t('player.dateOfBirth'), birthDate ? formatDate(birthDate) : ''],
            [t('player.age'), age],
            [t('player.country'), country],
            [t('player.height'), height],
            [t('player.preferredFoot'), preferredFoot],
            [t('player.shirtNumber'), shirt != null ? `#${shirt}` : ''],
            [t('player.status'), player?.status],
            [t('player.captain'), player?.isCaptain != null ? (player.isCaptain ? t('common.yes') : t('common.no')) : ''],
            [t('player.coach'), player?.isCoach != null ? (player.isCoach ? t('common.yes') : t('common.no')) : ''],
          ]
            .filter(([, v]) => v !== '' && v != null && v !== '—')
            .map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[.03] p-3">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{k}</dt>
                <dd className="mt-0.5 text-sm font-medium capitalize">{String(v)}</dd>
              </div>
            ))}
        </dl>
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ============= CURRENT TEAM ============= */}
        <SectionCard icon={Home} title={t('player.currentTeam')} accent={primary}>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <TeamLogo name={teamName} src={teamLogo} size={44} className="rounded-xl" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{teamName || '—'}</p>
                <p className="text-xs text-[var(--color-muted)]">
                  {onLoan ? t('player.onLoanLabel') : t('player.permanent')}
                  {mainLeague?.leagueName ? ` · ${mainLeague.leagueName}` : ''}
                  {mainLeague?.season ? ` · ${mainLeague.season}` : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                [t('player.primary'), teamColors.color],
                [t('player.alternate'), teamColors.colorAlternate],
                [t('player.awayAlt'), teamColors.colorAwayAlternate],
              ].filter(([, c]) => c).map(([label, c]) => (
                <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/5 bg-white/[.03] px-2.5 py-1 text-[10px]">
                  <span className="h-3 w-3 rounded-full ring-1 ring-white/10" style={{ background: ensureHex(c) }} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* ============= POSITION ============= */}
        <SectionCard icon={Grid3x3} title={t('player.position')} accent={primary}>
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.primaryPosition')}</p>
              <p className="mt-0.5 text-sm font-semibold">{primaryPosition || '—'}</p>
            </div>
            {positions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.allPositions')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {positions.map((p, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium"
                      style={{
                        background: p.isMainPosition ? `${primary}22` : 'rgba(255,255,255,.03)',
                        color: p.isMainPosition ? primary : 'var(--color-muted)',
                        border: `1px solid ${p.isMainPosition ? `${primary}55` : 'rgba(255,255,255,.06)'}`,
                      }}
                    >
                      {p.strPosShort?.label || p.strPos?.label || '—'}
                      {p.occurences != null && <em className="not-italic opacity-70">· {p.occurences}</em>}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* ============= MARKET VALUE ============= */}
      <SectionCard
        icon={DollarSign}
        title={t('player.marketValue')}
        accent={primary}
        action={marketValue ? (
          <span className="rounded-lg px-2.5 py-1 text-xs font-bold" style={{ background: `${primary}1a`, color: primary }}>
            {formatMoney(marketValue)}
          </span>
        ) : null}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/[.03] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.currentValue')}</p>
            <p className="mt-1 font-display text-2xl font-bold" style={{ color: primary }}>
              {marketValue != null ? formatMoney(marketValue) : '—'}
            </p>
            {marketValues.length > 0 && (
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                {t('player.lastUpdated', { date: formatDate(readDate(marketValues[marketValues.length - 1].date)) })}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/[.03] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.historyRange')}</p>
            <p className="mt-1 font-display text-2xl font-bold">
              {marketValues.length > 0 ? (
                <>
                  {formatMoney(Math.min(...marketValues.map((m) => m.value || 0)))}
                  <span className="text-sm text-[var(--color-muted)]"> – </span>
                  {formatMoney(Math.max(...marketValues.map((m) => m.value || 0)))}
                </>
              ) : '—'}
            </p>
            <p className="mt-1 text-xs text-[var(--color-muted)]">{t('player.historicalEntries', { count: marketValues.length })}</p>
          </div>
        </div>

        {marketValues.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.valueOverTime')}</p>
            <MiniBarChart data={marketValues.map((m) => ({ date: m.date, value: m.value }))} accent={primary} />
          </div>
        )}
      </SectionCard>

      {/* ============= SEASON STATISTICS — FotMob-style chart ============= */}
      <SectionCard icon={BarChart2} title={t('player.seasonStatistics')} accent={primary}
        action={mainLeague?.season ? (
          <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-medium text-[var(--color-muted)]">
            {mainLeague.leagueName} · {mainLeague.season}
          </span>
        ) : null}
      >
        {mainLeagueStats.length > 0 ? <PlayerStatsChart stats={mainLeagueStats} accent={primary} /> : (
          <p className="text-sm text-[var(--color-muted)]">{t('player.noSeasonStats')}</p>
        )}
      </SectionCard>

      {/* ============= TOURNAMENT STATISTICS (statSeasons) ============= */}
      <SectionCard icon={Award} title={t('player.tournamentStatistics')} accent={primary}>
        {statSeasons.length > 0 ? (
          <div className="space-y-3">
            {statSeasons.slice(0, 6).map((season, i) => (
              <div key={i} className="rounded-xl bg-white/[.03] p-3">
                <p className="mb-2 text-xs font-semibold">{season?.seasonName || '—'}</p>
                <div className="flex flex-wrap gap-2">
                  {(season?.tournaments || []).map((tt, j) => (
                    <span
                      key={j}
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px]"
                      style={{
                        background: tt.hasDeepStats ? `${primary}15` : 'rgba(255,255,255,.03)',
                        borderColor: tt.hasDeepStats ? `${primary}55` : 'rgba(255,255,255,.06)',
                        color: tt.hasDeepStats ? primary : 'var(--color-muted)',
                      }}
                    >
                      <Award className="h-3 w-3" />
                      {tt?.name || '—'}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">{t('player.noTournamentStats')}</p>
        )}
      </SectionCard>

      {/* ============= LEAGUE STATISTICS (career seasonEntries) ============= */}
      <SectionCard icon={TrendingUp} title={t('player.leagueStatistics')} accent={primary}>
        {seniorSeasons.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
                  <th className="py-2 pr-3 font-semibold">{t('player.season')}</th>
                  <th className="px-3 py-2 font-semibold">{t('player.team')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('player.apps')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('player.goals')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('player.assists')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('player.rating')}</th>
                </tr>
              </thead>
              <tbody>
                {seniorSeasons.slice(0, 12).map((s, i) => (
                  <tr key={i} className="border-b border-white/[.03] last:border-0">
                    <td className="py-2 pr-3 font-medium">{s?.seasonName || '—'}</td>
                    <td className="px-3 py-2 text-[var(--color-muted)]">{s?.team || '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">{s?.appearances ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">{s?.goals ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">{s?.assists ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {s?.rating?.rating ? <span style={{ color: ratingColor(Number(s.rating.rating)) }}>{s.rating.rating}</span> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">{t('player.noLeagueStats')}</p>
        )}
      </SectionCard>

      {/* ============= CAREER HISTORY ============= */}
      <SectionCard icon={Clock} title={t('player.careerHistory')} accent={primary}>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.seniorCareer')}</p>
        <CareerTable entries={seniorTeamEntries} />
        {nationalTeamEntries.length > 0 && (
          <>
            <p className="mb-3 mt-5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{t('player.nationalTeam')}</p>
            <CareerTable entries={nationalTeamEntries} />
          </>
        )}
      </SectionCard>

      {/* ============= RECENT MATCHES ============= */}
      <SectionCard
        icon={Activity}
        title={t('player.recentMatches')}
        accent={primary}
        action={recentMatches.length > 0 ? (
          <span className="text-xs text-[var(--color-muted)]">{t('common.matches', { count: recentMatches.length })}</span>
        ) : null}
      >
        {recentMatches.length > 0 ? (
          <div className="space-y-1.5">
            {recentMatches.slice(0, 8).map((m, i) => (
              <RecentMatchCard key={m?.id || i} m={m} accent={primary} onClick={(mid) => nav(`/match/${mid}`)} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">{t('player.noRecentMatches')}</p>
        )}
      </SectionCard>

      {/* ============= MARKET VALUE HISTORY ============= */}
      {marketValues.length > 0 && (
        <SectionCard icon={TrendingUp} title={t('player.marketValueHistory')} accent={primary}
          action={<span className="text-xs text-[var(--color-muted)]">{t('common.entries', { count: marketValues.length })}</span>}
        >
          <MarketValueChart
            values={marketValues}
            careerEntries={seniorTeamEntries}
            accent={primary}
          />
        </SectionCard>
      )}

      {/* ============= POSITION INFORMATION ============= */}
      {positions.length > 0 && (
        <SectionCard icon={Shield} title={t('player.positionInformation')} accent={primary}>
          <div className="space-y-2">
            {positions.map((p, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl bg-white/[.03] px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold"
                    style={{ background: p.isMainPosition ? `${primary}22` : 'rgba(255,255,255,.05)', color: p.isMainPosition ? primary : 'var(--color-muted)' }}
                  >
                    {p.strPosShort?.label || '—'}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{p.strPos?.label || '—'}</p>
                    {p.isMainPosition && <p className="text-[10px] text-[var(--color-emerald)]">{t('player.mainPosition')}</p>}
                  </div>
                </div>
                <p className="text-xs text-[var(--color-muted)]">{t('common.occurrences', { count: p.occurences ?? 0 })}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  )
}
