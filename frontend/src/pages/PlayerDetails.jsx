import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, User, Calendar, Flag,
  TrendingUp, Activity, Award, BarChart2, Clock,
  DollarSign, Info, Grid3x3, ChevronRight, Home, Shield,
  Star, Target, Send, Hash, Crown,
} from 'lucide-react'
import TeamLogo from '@/components/ui/TeamLogo'
import FollowButton from '@/components/ui/FollowButton'
import Section from '@/components/ui/Section'
import BackButton from '@/components/ui/BackButton'
import StickyTabs from '@/components/ui/StickyTabs'
import EntityHeader from '@/components/ui/EntityHeader'
import FactStrip from '@/components/ui/FactStrip'
import { ListGroup, ListRow, TINTS } from '@/components/profile/ListGroup'
import ErrorState from '@/components/ui/ErrorState'
import MarketValueChart from '@/components/player/MarketValueChart'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import useDocumentMeta from '@/hooks/useDocumentMeta'
import { playerImageUrl } from '@/utils/images'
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

const ensureHex = (c) => (c && c.startsWith('#') ? c : c ? `#${c}` : '#30d158')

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

/** One colourful headline-stat tile (Rating, Goals, Assists, Appearances…). */
function StatTile({ icon: Icon, tint, label, value }) {
  return (
    <div className="list-group flex flex-col items-center gap-1.5 px-2 py-4 text-center">
      <span className="list-icon" style={{ background: tint }} aria-hidden="true">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <p className="font-display text-lg font-bold leading-tight tabular-nums">{value ?? '—'}</p>
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
    </div>
  )
}

/* ========================================================================
   FotMob-inspired Player Stats Chart
   SVG radar chart + animated horizontal stat bars
   ======================================================================== */
/*
 * Per-metric reference ceilings for the radar/bar chart below.
 *
 * BUG FIX: this chart used to normalize every stat against a single shared
 * `maxVal = Math.max(...allStats)`. Because "Minutes played" is on a totally
 * different scale (thousands) than almost everything else (goals, assists,
 * rating...), that one axis silently became the de-facto 100% mark and every
 * other axis — and every other bar — got crushed down near zero next to it.
 * Stats measured in different units can't share one scale, so each metric
 * below is normalized against its own realistic ceiling instead.
 */
const STAT_CEILINGS = [
  [/rating/i, 10],
  [/expected assists|\bxa\b/i, 15],
  [/expected goals|\bxg\b/i, 25],
  [/minutes/i, 3420], // a full 38-match season
  [/goals?/i, 30],
  [/assists?/i, 20],
  [/appearances|matches played/i, 45],
  [/shots? on target/i, 60],
  [/shots?/i, 100],
  [/key passes|chances created/i, 60],
  [/pass/i, 3000],
  [/tackles?/i, 120],
  [/interceptions?/i, 80],
  [/dribbles?/i, 100],
  [/duels? won/i, 200],
  [/aerial/i, 150],
  [/clearances?/i, 150],
  [/saves?/i, 150],
  [/clean sheets?/i, 25],
  [/fouls?/i, 80],
  [/offsides?/i, 20],
  [/yellow/i, 12],
  [/red/i, 4],
  [/%|percentage|accuracy/i, 100],
]
/** The ceiling this stat's value is normalized against — its own scale, never another stat's. */
function ceilingFor(title, value) {
  const hit = STAT_CEILINGS.find(([re]) => re.test(title || ''))
  if (hit) return hit[1]
  // Unknown metric: fall back to its own value so it isn't distorted by
  // (or doesn't distort) any other axis.
  return Math.max(Math.abs(value) * 1.15, 1)
}

function PlayerStatsChart({ stats, accent }) {
  // Each stat is normalized independently against its own ceiling (0–1),
  // never against another stat's raw value — see STAT_CEILINGS above.
  const normalized = stats.map((s) => {
    const value = Number(s.value)
    const isValid = Number.isFinite(value)
    const norm = isValid ? Math.max(0, Math.min(1, value / ceilingFor(s.title, value))) : 0
    return { ...s, value: s.value, numericValue: isValid ? value : null, norm }
  })

  // Pick up to 8 stats for the radar (prioritize common football stats).
  const priority = ['Rating', 'Goals', 'Assists', 'Appearances', 'Minutes played', 'Shots', 'Passes', 'Tackles', 'Interceptions', 'Dribbles', 'Fouls', 'Offsides', 'Yellow cards', 'Red cards']
  const sorted = [...normalized].sort((a, b) => {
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
  // The canvas is taller than it is wide: the circle itself is sized/centered
  // from `radarSize`, but the viewBox extends 40px further down so a label
  // sitting on the bottom axis (its two lines of text) has room to render
  // without being clipped by the SVG's own edge.
  const radarSize = 260
  const radarWidth = radarSize + 120 // side room for long labels ("Appearances", "Minutes played")
  const radarHeight = radarSize + 40
  const centerX = radarWidth / 2
  const centerY = radarSize / 2
  const radius = radarSize / 2 - 40
  const angleStep = (2 * Math.PI) / radarStats.length
  const polarToCart = (angle, r) => ({
    x: centerX + r * Math.cos(angle - Math.PI / 2),
    y: centerY + r * Math.sin(angle - Math.PI / 2),
  })

  // Grid rings (4 levels: 25%, 50%, 75%, 100%)
  const rings = [0.25, 0.5, 0.75, 1]

  // Data polygon points — each vertex uses that stat's own norm (0–1)
  const dataPoints = radarStats.map((s, i) => polarToCart(i * angleStep, radius * s.norm))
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
          <div className="relative w-full" style={{ maxWidth: radarWidth }}>
            <svg
              viewBox={`0 0 ${radarWidth} ${radarHeight}`}
              className="h-auto w-full"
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
                    stroke="color-mix(in srgb, var(--color-white) 6%, transparent)"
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
                    x1={centerX}
                    y1={centerY}
                    x2={p.x.toFixed(2)}
                    y2={p.y.toFixed(2)}
                    stroke="color-mix(in srgb, var(--color-white) 4%, transparent)"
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
                const isLeft = lp.x < centerX - 10
                const isRight = lp.x > centerX + 10
                const anchor = isLeft ? 'end' : isRight ? 'start' : 'middle'
                const dx = isLeft ? -6 : isRight ? 6 : 0
                const dy = lp.y < centerY - 10 ? -4 : lp.y > centerY + 10 ? 12 : 4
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
          const isValid = s.numericValue != null && s.numericValue > 0
          // Each bar fills relative to ITS OWN ceiling, not the other stats'.
          const pct = isValid ? Math.max(3, s.norm * 100) : 0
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
                <span className="text-xs font-medium text-[var(--color-muted)]">{s?.title || '—'}</span>
                <span
                  className="font-mono text-xs font-bold"
                  style={{ color: accent || 'var(--color-emerald)' }}
                >
                  {s?.value ?? '—'}
                </span>
              </div>
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-white)_7%,transparent)]">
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
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start transition hover:bg-[color-mix(in_srgb,var(--color-white)_6%,transparent)] disabled:opacity-60"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{m?.leagueName || t('player.match')}</p>
        <p className="truncate text-xs text-[var(--color-muted)]">
          {date ? formatKickoffFull(date) : '—'}
          {m?.minutesPlayed != null ? ` · ${m.minutesPlayed}'` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-[color-mix(in_srgb,var(--color-white)_6%,transparent)] px-2 py-1 font-mono text-xs font-semibold">
          {m?.homeScore != null && m?.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '—'}
        </span>
        {r != null && (
          <span
            className="rounded-md px-1.5 py-0.5 text-xs font-bold"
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
      <table className="w-full text-start text-sm">
        <thead>
          <tr className="border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] text-xs uppercase tracking-wide text-[var(--color-muted)]">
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
              <tr key={i} className="border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] last:border-0">
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{e?.team || '—'}</span>
                    {e?.active && (
                      <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-xs font-bold uppercase text-[var(--color-emerald)]">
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
  const { loggedIn } = useAuth()
  const { reportActivity } = useGamification()
  const nav = useNavigate()
  const [player, setPlayer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [tab, setTab] = useState('overview')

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
    setLoading(true); setError('')
    api.getPlayer(id, c.signal)
      .then((d) => setPlayer(unwrap(d)))
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message || 'Unable to load player.') })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [id, reloadKey])


  // ----- Derived data -----
  const teamColors = player?.primaryTeam?.teamColors || {}
  const primary = ensureHex(teamColors.color || '#30d158')
  const alternate = ensureHex(teamColors.colorAlternate || primary)
  const awayAlt = ensureHex(teamColors.colorAwayAlternate || alternate)
  const onPrimary = readableTextOn(primary)

  const name = getLocalizedName({ name: first(player, 'name', 'playerName', 'fullName'), nameFa: player?.nameFa }, language) || t('common.unknownPlayer', t('player.unknownPlayer', 'Unknown player'))
  useDocumentMeta(
    player ? t('seo.playerTitle', { name }) : undefined,
    player ? t('seo.playerDescription', { name }) : undefined,
  )
  const image = playerImageFrom(player) || playerImageUrl(player?.id ?? player?.playerId ?? id)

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

  // Headline stats for the "season snapshot" strip — pulled from the same
  // raw stats used by the chart on the Stats tab, matched by title keyword.
  const findStat = (re) => mainLeagueStats.find((st) => re.test(st?.title || ''))
  const ratingStat = findStat(/rating/i)
  const goalsStat = findStat(/^goals?$/i) || findStat(/goals?/i)
  const assistsStat = findStat(/assists?/i)
  const appsStat = findStat(/appearances|matches played/i)
  const hasSnapshot = !!(ratingStat || goalsStat || assistsStat || appsStat)

  if (loading) return <Skeleton />
  if (error || !player) {
    return (
      <ErrorState
        title={error ? t('errors.generic') : t('player.notFound')}
        message={error || undefined}
        onRetry={error ? () => setReloadKey((n) => n + 1) : undefined}
      >
        <Link to="/search" className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">
          {t('player.searchPlayers')}
        </Link>
      </ErrorState>
    )
  }

  const tabs = [
    { key: 'overview', label: t('profilex.tabOverview') },
    { key: 'stats', label: t('detailx.tabStats') },
    { key: 'matches', label: t('detailx.tabMatches') },
    { key: 'career', label: t('detailx.tabCareer') },
  ]
  const openMatch = (mid) => nav(`/match/${mid}`)
  const nothing = (text) => <p className="py-6 text-center text-sm text-[var(--color-muted)]">{text || t('detailx.noData')}</p>
  const lastValue = marketValues.length > 0 ? marketValues[marketValues.length - 1] : null

  return (
    <div
      className="mx-auto max-w-3xl space-y-5"
      style={{ '--team-primary': primary, '--team-alternate': alternate, '--team-away-alt': awayAlt }}
    >
      <BackButton fallback="/search" />

      {/* ============= HEADER ============= */}
      <EntityHeader
        tint={primary}
        round
        fallback="player"
        image={image}
        imageAlt={name}
        title={name}
        lines={
          <>
            {teamName && (teamId
              ? <Link to={`/team/${teamId}`} className="inline-flex items-center gap-1.5 font-medium text-[var(--color-emerald)] hover:underline"><TeamLogo name={teamName} src={teamLogo} size={16} />{teamName}</Link>
              : <span>{teamName}</span>)}
            {onLoan && <span>· {t('detailx.loan')}</span>}
            {primaryPosition && <span>· {primaryPosition}</span>}
            {shirt != null && <span>· #{shirt}</span>}
          </>
        }
        action={<FollowButton kind="player" id={id} name={name} className="!rounded-full" style={{ background: primary, color: onPrimary }} />}
      >
        <FactStrip
          items={[
            { label: t('player.age'), value: age },
            { label: t('player.height'), value: height },
            { label: t('player.preferredFoot'), value: preferredFoot },
            { label: t('detailx.marketValue'), value: marketValue != null ? formatMoney(marketValue) : '' },
          ]}
        />
      </EntityHeader>

      <StickyTabs items={tabs} value={tab} onChange={setTab} layoutId="player-tabs" ariaLabel={name} />

      {/* ============= OVERVIEW ============= */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {hasSnapshot && (
            <section>
              <h2 className="mb-2 px-1 font-display text-lg font-semibold tracking-tight">{t('player.seasonSnapshot')}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {ratingStat && (
                  <StatTile icon={Star} tint={TINTS.orange} label={t('player.rating')} value={
                    <span style={{ color: ratingColor(Number(ratingStat.value)) }}>{ratingStat.value}</span>
                  } />
                )}
                {goalsStat && <StatTile icon={Target} tint={TINTS.green} label={t('player.goalsLabel')} value={goalsStat.value} />}
                {assistsStat && <StatTile icon={Send} tint={TINTS.blue} label={t('player.assistsLabel')} value={assistsStat.value} />}
                {appsStat && <StatTile icon={Calendar} tint={TINTS.purple} label={t('player.apps')} value={appsStat.value} />}
              </div>
            </section>
          )}

          <ListGroup title={t('detailx.aboutPlayer')}>
            <ListRow icon={User} tint={TINTS.blue} label={t('player.fullName')} value={name} />
            {birthDate && <ListRow icon={Calendar} tint={TINTS.orange} label={t('player.dateOfBirth')} value={formatDate(birthDate)} />}
            {country && <ListRow icon={Flag} tint={TINTS.teal} label={t('player.country')} value={country} />}
            {teamName && <ListRow icon={Shield} tint={TINTS.green} label={t('detailx.currentClub')} value={teamName} to={teamId ? `/team/${teamId}` : undefined} />}
            {shirt != null && <ListRow icon={Hash} tint={TINTS.purple} label={t('player.shirtNumber')} value={`#${shirt}`} />}
            {player?.isCaptain && <ListRow icon={Crown} tint="red" label={t('player.captain')} value={t('common.yes')} />}
          </ListGroup>

          {positions.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 font-display text-lg font-semibold tracking-tight">{t('detailx.positions')}</h2>
              <div className="flex flex-wrap gap-2">
                {positions.map((p, i) => {
                  const label = p.strPos?.label || p.strPosShort?.label || '—'
                  const main = !!p.isMainPosition
                  return (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold"
                      style={main
                        ? { background: primary, color: onPrimary }
                        : { background: 'color-mix(in srgb, var(--color-white) 6%, transparent)', color: 'var(--color-white)' }}
                    >
                      {label}
                      {p.occurences != null && (
                        <span className="text-xs font-normal opacity-75">{t('common.occurrences', { count: p.occurences })}</span>
                      )}
                    </span>
                  )
                })}
              </div>
            </section>
          )}

          {recentMatches.length > 0 && (
            <Section
              title={t('player.recentMatches')}
              action={<button type="button" onClick={() => setTab('matches')} className="inline-flex min-h-9 items-center font-medium text-[var(--color-emerald)]">{t('profilex.seeAll')}</button>}
            >
              <div className="space-y-1.5">
                {recentMatches.slice(0, 3).map((m, i) => <RecentMatchCard key={m?.id || i} m={m} accent={primary} onClick={openMatch} />)}
              </div>
            </Section>
          )}
        </div>
      )}

      {/* ============= STATS ============= */}
      {tab === 'stats' && (
        <div className="space-y-5">
          <Section title={t('player.seasonStatistics')} action={mainLeague?.season ? `${mainLeague.leagueName || ''} · ${mainLeague.season}` : null}>
            {mainLeagueStats.length > 0 ? <PlayerStatsChart stats={mainLeagueStats} accent={primary} /> : nothing(t('player.noSeasonStats'))}
          </Section>

          <Section title={t('player.leagueStatistics')} flush>
            {seniorSeasons.length > 0 ? (
              <div className="overflow-x-auto p-4">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] text-xs text-[var(--color-muted)]">
                      <th className="py-2 pe-3 text-start font-semibold">{t('player.season')}</th>
                      <th className="px-3 py-2 text-start font-semibold">{t('player.team')}</th>
                      <th className="px-3 py-2 text-end font-semibold">{t('player.apps')}</th>
                      <th className="px-3 py-2 text-end font-semibold">{t('player.goals')}</th>
                      <th className="px-3 py-2 text-end font-semibold">{t('player.assists')}</th>
                      <th className="px-3 py-2 text-end font-semibold">{t('player.rating')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seniorSeasons.slice(0, 12).map((s, i) => (
                      <tr key={i} className="border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] last:border-0">
                        <td className="whitespace-nowrap py-2.5 pe-3 font-medium">{s?.seasonName || '—'}</td>
                        <td className="px-3 py-2.5 text-[var(--color-muted)]">{s?.team || '—'}</td>
                        <td className="px-3 py-2.5 text-end tabular-nums">{s?.appearances ?? '—'}</td>
                        <td className="px-3 py-2.5 text-end tabular-nums">{s?.goals ?? '—'}</td>
                        <td className="px-3 py-2.5 text-end tabular-nums">{s?.assists ?? '—'}</td>
                        <td className="px-3 py-2.5 text-end tabular-nums">
                          {s?.rating?.rating ? <span style={{ color: ratingColor(Number(s.rating.rating)) }}>{s.rating.rating}</span> : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="p-4">{nothing(t('player.noLeagueStats'))}</div>}
          </Section>

          {statSeasons.length > 0 && (
            <ListGroup title={t('player.tournamentStatistics')}>
              {statSeasons.slice(0, 6).map((season, i) => (
                <ListRow
                  key={i}
                  label={season?.seasonName || '—'}
                  description={(season?.tournaments || []).map((x) => x?.name).filter(Boolean).join(' · ')}
                  chevron={false}
                />
              ))}
            </ListGroup>
          )}
        </div>
      )}

      {/* ============= MATCHES ============= */}
      {tab === 'matches' && (
        <Section title={t('player.recentMatches')} action={recentMatches.length ? t('common.matches', { count: recentMatches.length }) : null}>
          {recentMatches.length > 0 ? (
            <div className="space-y-1.5">
              {recentMatches.slice(0, 12).map((m, i) => <RecentMatchCard key={m?.id || i} m={m} accent={primary} onClick={openMatch} />)}
            </div>
          ) : nothing(t('player.noRecentMatches'))}
        </Section>
      )}

      {/* ============= CAREER ============= */}
      {tab === 'career' && (
        <div className="space-y-5">
          {(marketValue != null || marketValues.length > 0) && (
            <Section title={t('detailx.marketValue')} action={lastValue ? t('player.lastUpdated', { date: formatDate(readDate(lastValue.date)) }) : null}>
              <div className="mb-4 flex items-end justify-between gap-4">
                <p className="font-display text-3xl font-bold tracking-tight" style={{ color: primary }}>
                  {marketValue != null ? formatMoney(marketValue) : '—'}
                </p>
                {marketValues.length > 0 && (
                  <p className="text-end text-sm text-[var(--color-muted)]">
                    {formatMoney(Math.min(...marketValues.map((m) => m.value || 0)))} – {formatMoney(Math.max(...marketValues.map((m) => m.value || 0)))}
                  </p>
                )}
              </div>
              {marketValues.length > 0 && (
                <MarketValueChart values={marketValues} careerEntries={seniorTeamEntries} accent={primary} />
              )}
            </Section>
          )}

          <Section title={t('player.seniorCareer')} flush>
            <div className="p-4"><CareerTable entries={seniorTeamEntries} /></div>
          </Section>

          {nationalTeamEntries.length > 0 && (
            <Section title={t('player.nationalTeam')} flush>
              <div className="p-4"><CareerTable entries={nationalTeamEntries} /></div>
            </Section>
          )}
        </div>
      )}
    </div>
  )
}
