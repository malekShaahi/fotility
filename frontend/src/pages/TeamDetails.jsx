import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, UserPlus, UserX, Calendar, Flag,
  TrendingUp, Activity, Award, BarChart2, Clock,
  Info, Grid3x3, ChevronRight, Shield,
  Loader, Users, Target, Zap, Star, MapPin, Repeat,
} from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import TeamLogo from '@/components/ui/TeamLogo'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import useGamification from '@/hooks/useGamification'

// ========== Helpers ==========
const unwrap = (d) => d?.team || d?.data?.team || d?.data || d?.result || d?.resualt || d
const first = (o, ...keys) => keys.map((k) => o?.[k]).find((v) => v !== undefined && v !== null && v !== '')

const teamLogoFrom = (team, id) => {
  const raw = team?.teamLogo || team?.details?.teamLogo
  if (raw) return raw
  if (id) return `https://images.fotmob.com/image_resources/logo/teamlogo/${id}.png`
  return ''
}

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

const formatDateTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatMoney = (value, currency = 'EUR') => {
  if (value == null || Number.isNaN(Number(value))) return '—'
  const n = Number(value)
  const symbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : ''
  if (n >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${symbol}${(n / 1_000).toFixed(0)}k`
  return `${symbol}${n}`
}

// Color utilities (same pattern as PlayerDetails)
const ensureHex = (c) => {
  if (!c || typeof c !== 'string') return '#12e29a'
  const hex = c.replace(/^#/, '')
  if (/^[0-9a-f]{3,8}$/i.test(hex)) return `#${hex}`
  return '#12e29a'
}

const luminance = (hex) => {
  const h = ensureHex(hex).replace('#', '')
  const r = parseInt(h.substring(0, 2), 16) / 255
  const g = parseInt(h.substring(2, 4), 16) / 255
  const b = parseInt(h.substring(4, 6), 16) / 255
  const toLinear = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

const readableTextOn = (hex) => luminance(hex) > 0.35 ? '#000000' : '#ffffff'

// ========== Sub-components ==========

function SectionCard({ icon: Icon, title, accent, action, children }) {
  return (
    <GlassCard className="p-5" tilt={false}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span
              className="grid h-8 w-8 place-items-center rounded-lg"
              style={{ background: `${accent || 'var(--color-emerald)'}18`, color: accent || 'var(--color-emerald)' }}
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

function StatTile({ icon: Icon, label, value, accent }) {
  return (
    <GlassCard className="p-4" tilt={false}>
      <div className="flex items-center gap-2 mb-1.5">
        {Icon && <Icon className="h-3.5 w-3.5" style={{ color: accent || 'var(--color-emerald)' }} />}
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">{label}</span>
      </div>
      <p className="font-display text-xl font-bold" style={{ color: accent || 'var(--color-emerald)' }}>{value ?? '—'}</p>
    </GlassCard>
  )
}

// ========== Position History Chart (SVG) ==========
function PositionHistoryChart({ ranks, accent, teamName }) {
  const { t } = useLanguage()
  const containerRef = useRef(null)
  const [width, setWidth] = useState(600)
  const [hoveredIndex, setHoveredIndex] = useState(null)

  const sorted = [...(ranks || [])].sort((a, b) => (a.seasonName || '').localeCompare(b.seasonName || ''))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    ro.observe(el)
    setWidth(el.offsetWidth || 600)
    return () => ro.disconnect()
  }, [])

  const PAD = { top: 28, right: 16, bottom: 48, left: 40 }
  const CHART_H = 240
  const chartW = width - PAD.left - PAD.right
  const chartH = CHART_H - PAD.top - PAD.bottom

  const maxPos = sorted.length ? Math.max(...sorted.map((r) => r.numberOfTeams || 20), 4) : 4

  const xStep = chartW / Math.max(sorted.length - 1, 1)
  const xOf = (i) => PAD.left + i * xStep
  const yOf = (pos) => PAD.top + ((pos - 1) / (maxPos - 1 || 1)) * chartH

  const handleMouseMove = (e) => {
    const svg = containerRef.current?.querySelector('svg')
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const mx = e.clientX - rect.left
    let closest = -1
    let minDist = Infinity
    sorted.forEach((_, i) => {
      const dist = Math.abs(xOf(i) - mx)
      if (dist < minDist) { minDist = dist; closest = i }
    })
    setHoveredIndex(minDist < 30 ? closest : null)
  }

  if (sorted.length < 2) {
    return <p className="text-sm text-[var(--color-muted)]">{t('team.notEnoughSeasons')}</p>
  }

  const linePath = sorted.map((r, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(2)},${yOf(r.position).toFixed(2)}`).join(' ')
  const areaPath = linePath + ` L ${xOf(sorted.length - 1).toFixed(2)},${(PAD.top + chartH).toFixed(2)} L ${PAD.left.toFixed(2)},${(PAD.top + chartH).toFixed(2)} Z`

  const hovered = hoveredIndex != null ? sorted[hoveredIndex] : null

  // Y-axis: positions (inverted: 1 at top)
  const yTicks = []
  const step = Math.max(1, Math.floor(maxPos / 5))
  for (let p = 1; p <= maxPos; p += step) yTicks.push(p)

  return (
    <div ref={containerRef} className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${CHART_H}`}
        className="w-full select-none"
        style={{ height: CHART_H, overflow: 'visible' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id="pos-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.22} />
            <stop offset="80%" stopColor={accent} stopOpacity={0.02} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {yTicks.map((pos) => (
          <g key={pos}>
            <line x1={PAD.left} y1={yOf(pos)} x2={PAD.left + chartW} y2={yOf(pos)} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <text x={PAD.left - 8} y={yOf(pos) + 3.5} textAnchor="end" fill="var(--color-muted-dim)" style={{ fontSize: '10px', fontFamily: 'var(--font-mono)' }}>{pos}</text>
          </g>
        ))}

        {/* X labels */}
        {sorted.map((r, i) => (
          <text
            key={i}
            x={xOf(i)}
            y={CHART_H - PAD.bottom + 16}
            textAnchor="middle"
            fill="var(--color-muted-dim)"
            style={{ fontSize: '9px', fontFamily: 'var(--font-mono)' }}
          >
            {(r.seasonName || '').replace('20', "'")}
          </text>
        ))}

        {/* Area + Line */}
        <path d={areaPath} fill="url(#pos-gradient)" />
        <path d={linePath} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 6px ${accent}55)` }} />

        {/* Dots */}
        {sorted.map((r, i) => (
          <circle key={i} cx={xOf(i)} cy={yOf(r.position)} r={hoveredIndex === i ? 5 : 3} fill={hoveredIndex === i ? accent : 'var(--color-surface)'} stroke={accent} strokeWidth={hoveredIndex === i ? 2.5 : 1.5} style={{ transition: 'r 0.15s ease', cursor: 'pointer' }} onMouseEnter={() => setHoveredIndex(i)} />
        ))}

        {/* Crosshair on hover */}
        {hoveredIndex != null && (
          <line x1={xOf(hoveredIndex)} y1={PAD.top} x2={xOf(hoveredIndex)} y2={PAD.top + chartH} stroke={accent} strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
        )}
      </svg>

      {/* Tooltip */}
      {hovered && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="pointer-events-none absolute z-10"
          style={{ left: Math.min(xOf(hoveredIndex), width - 190), top: yOf(hovered.position) - 60, width: 180 }}
        >
          <div className="rounded-xl border border-white/10 bg-[var(--color-elevated)]/95 px-3 py-2.5 shadow-xl backdrop-blur-md">
            <p className="font-display text-base font-bold" style={{ color: accent }}>{hovered.position}{hovered.position === 1 ? 'st' : hovered.position === 2 ? 'nd' : hovered.position === 3 ? 'rd' : 'th'}</p>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">{hovered.seasonName || '—'} · {hovered.tournamentName || '—'}</p>
            {hovered.stats && (
              <p className="mt-1 text-[10px] text-[var(--color-muted-dim)]">
                {hovered.stats.wins}W {hovered.stats.draws}D {hovered.stats.loss}L · {hovered.stats.points}pts
              </p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  )
}

// ========== Season Stats Bar Chart ==========
function SeasonStatsBars({ ranks, accent }) {
  const { t } = useLanguage()
  if (!ranks || ranks.length === 0) return <p className="text-sm text-[var(--color-muted)]">{t('team.noSeasonStats')}</p>
  const sorted = [...ranks].sort((a, b) => (b.seasonName || '').localeCompare(a.seasonName || '')).slice(0, 8)
  const maxPts = Math.max(...sorted.map((r) => r.stats?.points || 0), 1)
  return (
    <div className="space-y-2">
      {sorted.map((r, i) => {
        const pts = r.stats?.points || 0
        const pct = (pts / maxPts) * 100
        const w = r.stats?.wins || 0
        const d = r.stats?.draws || 0
        const l = r.stats?.loss || 0
        return (
          <div key={i} className="group">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--color-muted)]">{r.seasonName || '—'}</span>
              <span className="font-mono text-xs font-bold" style={{ color: accent }}>{pts} {t('team.pts')}</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[.06]">
              <div className="transition-[width] duration-300" style={{ width: `${(w / (w + d + l || 1)) * pct}%`, background: accent, minWidth: w > 0 ? 3 : 0 }} title={`${t('team.w')}: ${w}`} />
              <div className="transition-[width] duration-300" style={{ width: `${(d / (w + d + l || 1)) * pct}%`, background: `${accent}66`, minWidth: d > 0 ? 2 : 0 }} title={`${t('team.d')}: ${d}`} />
              <div className="transition-[width] duration-300" style={{ width: `${(l / (w + d + l || 1)) * pct}%`, background: `var(--color-red)`, opacity: 0.6, minWidth: l > 0 ? 2 : 0 }} title={`${t('team.l')}: ${l}`} />
            </div>
            <div className="mt-0.5 flex gap-3 text-[9px] text-[var(--color-muted-dim)]">
              <span>{w}{t('team.w')}</span><span>{d}{t('team.d')}</span><span>{l}{t('team.l')}</span><span>{t('team.pos')}: {r.position}/{r.numberOfTeams}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ========== W/D/L Donut ==========
function WDLDonut({ wins = 0, draws = 0, losses = 0, accent }) {
  const { t } = useLanguage()
  const w = Number(wins) || 0
  const d = Number(draws) || 0
  const l = Number(losses) || 0
  const total = w + d + l
  if (total === 0) return <p className="text-sm text-[var(--color-muted)]">{t('team.noMatchData')}</p>
  const wPct = (w / total) * 100
  const dPct = (d / total) * 100
  const lPct = (l / total) * 100
  const r = 50
  const c = 2 * Math.PI * r
  const wLen = (wPct / 100) * c
  const dLen = (dPct / 100) * c
  const lLen = (lPct / 100) * c
  const gap = 4
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="12" />
          <circle cx="60" cy="60" r={r} fill="none" stroke={accent} strokeWidth="12" strokeDasharray={`${Math.max(0, wLen - gap)} ${c - wLen + gap}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
          <circle cx="60" cy="60" r={r} fill="none" stroke={accent} strokeWidth="12" strokeDasharray={`${Math.max(0, dLen - gap)} ${c - dLen + gap}`} strokeDashoffset={-wLen} opacity="0.5" strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-red)" strokeWidth="12" strokeDasharray={`${Math.max(0, lLen - gap)} ${c - lLen + gap}`} strokeDashoffset={-(wLen + dLen)} opacity="0.6" strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold">{total}</span>
          <span className="text-[10px] text-[var(--color-muted)]">{t('team.matches')}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="font-display text-2xl font-bold" style={{ color: accent }}>{w}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{t('team.wins')}</p>
          <p className="text-[10px] text-[var(--color-muted-dim)]">{wPct.toFixed(0)}%</p>
        </div>
        <div>
          <p className="font-display text-2xl font-bold" style={{ color: `${accent}88` }}>{d}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{t('team.draws')}</p>
          <p className="text-[10px] text-[var(--color-muted-dim)]">{dPct.toFixed(0)}%</p>
        </div>
        <div>
          <p className="font-display text-2xl font-bold text-[var(--color-red)]">{l}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">{t('team.losses')}</p>
          <p className="text-[10px] text-[var(--color-muted-dim)]">{lPct.toFixed(0)}%</p>
        </div>
      </div>
    </div>
  )
}

// ========== Recent Form ==========
function RecentForm({ ranks, accent }) {
  const { t } = useLanguage()
  if (!ranks || ranks.length === 0) return null
  const sorted = [...ranks].sort((a, b) => (b.seasonName || '').localeCompare(a.seasonName || ''))
  const latest = sorted[0]
  if (!latest?.stats) return null
  const { wins, draws, loss } = latest.stats
  const total = (wins || 0) + (draws || 0) + (loss || 0)
  const pts = latest.stats.points || 0
  const maxPts = total * 3
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-[var(--color-muted)]">{t('team.latestSeason')} <span className="font-medium text-[var(--color-white)]">{latest.seasonName}</span></p>
          <p className="text-xs text-[var(--color-muted-dim)]">{latest.tournamentName} · {t('team.pos')}: {latest.position}/{latest.numberOfTeams}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold" style={{ color: accent }}>{pts}</p>
          <p className="text-[10px] text-[var(--color-muted)]">{t('team.points')}</p>
        </div>
      </div>
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[.06]">
        <div className="rounded-l-full transition-[width] duration-300" style={{ width: `${maxPts > 0 ? (pts / maxPts) * 100 : 0}%`, background: `linear-gradient(90deg, ${accent}, ${accent}88)` }} />
      </div>
      <p className="text-[10px] text-[var(--color-muted-dim)]">{t('team.possiblePoints', { pts, maxPts, pct: maxPts > 0 ? ((pts / maxPts) * 100).toFixed(0) : 0 })}</p>
    </div>
  )
}

// ========== Trophy List ==========
function TrophyList({ trophies, accent }) {
  const { t } = useLanguage()
  if (!trophies || trophies.length === 0) return <p className="text-sm text-[var(--color-muted)]">{t('team.noTrophies')}</p>
  return (
    <div className="space-y-2">
      {trophies.map((tr, i) => {
        const name = Array.isArray(tr.name) ? tr.name[0] : tr.name
        const won = Array.isArray(tr.won) ? Number(tr.won[0]) : Number(tr.won || 0)
        const runnerup = Array.isArray(tr.runnerup) ? Number(tr.runnerup[0]) : Number(tr.runnerup || 0)
        const area = Array.isArray(tr.area) ? tr.area[0] : tr.area || ''
        return (
          <div key={i} className="flex items-center gap-3 rounded-xl bg-white/[.03] p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg" style={{ background: `${accent}18`, color: accent }}>
              <Star />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{name || '—'}</p>
              {area && <p className="text-xs text-[var(--color-muted)]">{area}</p>}
            </div>
            <div className="flex items-center gap-2 text-xs">
              {won > 0 && <span className="rounded-full px-2 py-0.5 font-bold" style={{ background: `${accent}22`, color: accent }}>{t('team.wonTimes', { count: won })}</span>}
              {runnerup > 0 && <span className="rounded-full bg-white/5 px-2 py-0.5 text-[var(--color-muted)]">{t('team.runnerUpTimes', { count: runnerup })}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ========== Match Card ==========
function MatchCard({ m, onClick, teamId, accent }) {
  const { t, language } = useLanguage()
  const id = m?.id
  const home = m?.home || {}
  const away = m?.away || {}
  const isHome = Number(home.id) === Number(teamId)
  const opponent = isHome ? away : home
  const opponentName = getLocalizedName(opponent, language)
  const opponentLogo = opponent.id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${opponent.id}.png` : ''
  const date = readDate(m?.status?.utcTime)
  const finished = m?.status?.finished
  const scoreStr = m?.status?.scoreStr || (m?.home?.score != null ? `${m.home.score} - ${m.away.score}` : '')
  const homeScore = Number(m?.home?.score ?? 0)
  const awayScore = Number(m?.away?.score ?? 0)
  const teamScore = isHome ? homeScore : awayScore
  const oppScore = isHome ? awayScore : homeScore
  const result = !finished ? '' : teamScore > oppScore ? 'W' : teamScore < oppScore ? 'L' : 'D'
  const resultColor = result === 'W' ? 'var(--color-emerald)' : result === 'L' ? 'var(--color-red)' : 'var(--color-amber)'
  return (
    <button
      disabled={!id}
      onClick={() => id && onClick(id)}
      className="flex w-full items-center gap-3 rounded-xl bg-white/[.03] px-3 py-2.5 text-left transition hover:bg-white/[.06] disabled:opacity-60"
    >
      {finished && result && (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold" style={{ background: `${resultColor}18`, color: resultColor }}>{result}</span>
      )}
      {!finished && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-[var(--color-muted)]"><Calendar className="h-3.5 w-3.5" /></span>}
      <div className="grid h-8 w-8 shrink-0 place-items-center">
        {opponentLogo ? <img src={opponentLogo} alt="" className="h-6 w-6 object-contain" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{isHome ? t('team.vs') : t('team.at')} {opponentName || '—'}</p>
        <p className="truncate text-xs text-[var(--color-muted)]">{m?.tournament?.name || ''}{date ? ` · ${formatDateTime(date)}` : ''}</p>
      </div>
      {finished && scoreStr && (
        <span className="shrink-0 rounded-md bg-white/5 px-2 py-1 font-mono text-xs font-semibold">{scoreStr}</span>
      )}
      <ChevronRight className="h-3 w-3 shrink-0 text-[var(--color-muted-dim)] rtl:-scale-x-100" style={{ color: accent }} />
    </button>
  )
}

// ========== Coach History Table ==========
function CoachHistoryTable({ coaches, accent }) {
  const { t } = useLanguage()
  if (!coaches || coaches.length === 0) return <p className="text-sm text-[var(--color-muted)]">{t('team.noCoachHistory')}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-white/5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
            <th className="py-2 pr-3 font-semibold">{t('team.coach')}</th>
            <th className="px-3 py-2 font-semibold">{t('player.season')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('team.w')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('team.d')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('team.l')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('team.ppg')}</th>
          </tr>
        </thead>
        <tbody>
          {coaches.slice(0, 10).map((c, i) => (
            <tr key={i} className="border-b border-white/[.03] last:border-0">
              <td className="py-2 pr-3 font-medium">{c?.name || '—'}</td>
              <td className="px-3 py-2 text-[var(--color-muted)]">{c?.season || '—'}</td>
              <td className="px-3 py-2 text-right font-mono" style={{ color: accent }}>{c?.win ?? '—'}</td>
              <td className="px-3 py-2 text-right font-mono">{c?.draw ?? '—'}</td>
              <td className="px-3 py-2 text-right font-mono text-[var(--color-red)]">{c?.loss ?? '—'}</td>
              <td className="px-3 py-2 text-right font-mono font-semibold">{c?.pointsPerGame != null ? Number(c.pointsPerGame).toFixed(2) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ========== Transfer Row ==========
function ClubChip({ name, icon, strong, accent }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1">
      {icon ? (
        <img src={icon} alt="" className="h-4 w-4 shrink-0 object-contain" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      ) : null}
      <span className={`truncate text-xs ${strong ? 'font-semibold' : 'text-[var(--color-muted)]'}`} style={strong ? { color: accent } : undefined}>{name}</span>
    </span>
  )
}

function TransferRow({ transfer, teamId, accent }) {
  const { t } = useLanguage()
  const name = transfer?.name || '—'
  const pos = transfer?.position?.label || ''
  const value = transfer?.marketValue
  const onLoan = !!transfer?.onLoan
  const type = transfer?.transferType?.text || ''
  const date = formatDate(readDate(transfer?.transferDate))
  const fromId = transfer?.fromClubId
  const toId = transfer?.toClubId
  const fromIcon = transfer?.fromClubIcon || (fromId ? `https://images.fotmob.com/image_resources/logo/teamlogo/${fromId}.png` : '')
  const toIcon = transfer?.toClubIcon || (toId ? `https://images.fotmob.com/image_resources/logo/teamlogo/${toId}.png` : '')
  const isThisTeam = (clubId) => clubId != null && Number(clubId) === Number(teamId)

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white/[.03] px-3 py-3">
      <div className="min-w-0 basis-40 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-muted)]">
          {pos && <span>{pos}</span>}
          {onLoan && (
            <span className="rounded bg-[var(--color-amber)]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--color-amber)]">{t('team.loan')}</span>
          )}
          {type && <span className="capitalize">{type}</span>}
        </p>
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <ClubChip name={transfer?.fromClub || '—'} icon={fromIcon} strong={isThisTeam(fromId)} accent={accent} />
        <Repeat className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted-dim)]" />
        <ClubChip name={transfer?.toClub || '—'} icon={toIcon} strong={isThisTeam(toId)} accent={accent} />
      </div>

      <div className="ml-auto flex shrink-0 flex-col items-end gap-0.5">
        {value != null && <span className="font-mono text-xs font-bold" style={{ color: accent }}>{formatMoney(value)}</span>}
        {date && <span className="text-[10px] text-[var(--color-muted-dim)]">{date}</span>}
      </div>
    </div>
  )
}

// ========== Skeleton ==========
function Skeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="skeleton h-8 w-24" />
      <div className="skeleton h-48 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
      </div>
      <div className="skeleton h-64 w-full rounded-3xl" />
    </div>
  )
}

// ========== MAIN COMPONENT ==========
export default function TeamDetails() {
  const { language, t } = useLanguage()
  const { id } = useParams()
  const { loggedIn, refresh, isTeamFollowed } = useAuth()
  const { reportActivity } = useGamification()
  const nav = useNavigate()
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [optimisticFollowing, setOptimisticFollowing] = useState(null)

  // Report team_view activity to backend for challenge tracking.
  // Fire-and-forget — does not block the page or affect error state.
  const activityReported = useRef(false)
  useEffect(() => {
    if (!loggedIn || !id || activityReported.current) return
    activityReported.current = true
    reportActivity({ type: 'team_view', targetId: Number(id) }).catch(() => {})
  }, [loggedIn, id, reportActivity])

  useEffect(() => {
    const c = new AbortController()
    setLoading(true); setError(''); setOptimisticFollowing(null)
    api.getTeam(id, c.signal)
      .then((d) => setTeam(unwrap(d)))
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message || 'Unable to load team.') })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [id])

  const follow = async () => {
    if (!loggedIn) return
    setBusy(true); setError('')
    const wasFollowing = optimisticFollowing !== null ? optimisticFollowing : isTeamFollowed(id)
    setOptimisticFollowing(!wasFollowing)
    try {
      await (wasFollowing ? api.unfollowTeam(id) : api.followTeam(id))
      refresh().catch(() => {})
    } catch (e) {
      setOptimisticFollowing(wasFollowing)
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // Team colors
  const teamColorMap = team?.history?.teamColorMap || {}
  const primary = ensureHex(teamColorMap.color || '#12e29a')
  const alternate = ensureHex(teamColorMap.colorAlternate || primary)
  const awayAlt = ensureHex(teamColorMap.colorAwayAlternate || alternate)
  const onPrimary = readableTextOn(primary)

  // Team details
  const details = team?.details || {}
  const name = getLocalizedName({ name: details.name || team?.name, nameFa: details.nameFa || team?.nameFa }, language) || 'Unknown Team'
  const logo = teamLogoFrom(team, id)
  const country = details.country || ''
  const leagueName = details.primaryLeagueName || ''
  const latestSeason = details.latestSeason || ''
  const leagueId = details.primaryLeagueId
  const following = optimisticFollowing !== null ? optimisticFollowing : isTeamFollowed(id)

  // Fixtures
  const fixtures = team?.fixtures?.allFixtures || {}
  const nextMatch = fixtures.nextMatch?.[0]
  const lastMatch = fixtures.lastMatch?.[0]
  const allLastMatches = fixtures.lastMatch || []

  // History
  const history = team?.history || {}
  const ranks = history.historicalTableData?.ranks || []
  const trophies = history.trophyList || []
  const coaches = history.coachHistory || []

  // Transfers — prefer the grouped `data` payload (Players in / Players out),
  // fall back to partitioning `allTransfers` by this team's id.
  const transfersRaw = team?.transfers || {}
  const incoming = []
  const outgoing = []
  const groupedTransfers = transfersRaw.data
  if (groupedTransfers && typeof groupedTransfers === 'object') {
    Object.entries(groupedTransfers).forEach(([label, list]) => {
      if (!Array.isArray(list)) return
      if (/in/i.test(label)) incoming.push(...list)
      else if (/out/i.test(label)) outgoing.push(...list)
      else {
        list.forEach((t) => {
          if (Number(t?.toClubId) === Number(id)) incoming.push(t)
          else outgoing.push(t)
        })
      }
    })
  } else if (Array.isArray(transfersRaw.allTransfers)) {
    transfersRaw.allTransfers.forEach((t) => {
      if (Number(t?.toClubId) === Number(id) && Number(t?.fromClubId) !== Number(id)) incoming.push(t)
      else outgoing.push(t)
    })
  }
  const byDate = (a, b) => new Date(readDate(b?.transferDate) || 0) - new Date(readDate(a?.transferDate) || 0)
  incoming.sort(byDate)
  outgoing.sort(byDate)
  const totalTransfers = incoming.length + outgoing.length

  // Aggregate latest season W/D/L
  const sortedRanks = [...ranks].sort((a, b) => (b.seasonName || '').localeCompare(a.seasonName || ''))
  const latestStats = sortedRanks[0]?.stats || {}

  if (loading) return <Skeleton />
  if (error || !team) {
    return (
      <GlassCard className="p-10 text-center" tilt={false}>
        <Shield className="mx-auto mb-3 text-3xl text-[var(--color-muted)]" />
        <p className="text-sm text-[var(--color-muted)]">{error || t('team.notFound')}</p>
        <Link to="/search" className="mt-4 inline-block text-sm font-semibold text-[var(--color-emerald)] hover:underline">
          {t('team.searchTeams')}
        </Link>
      </GlassCard>
    )
  }

  return (
    <div
      className="mx-auto max-w-4xl space-y-5"
      style={{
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
          <div
            className="relative px-5 py-6 sm:px-7 sm:py-7"
            style={{
              background: `linear-gradient(120deg, ${primary} 0%, ${primary}cc 30%, ${alternate}66 65%, transparent 100%)`,
            }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage: `radial-gradient(circle at 20% 50%, ${awayAlt}55 0%, transparent 40%)`,
              }}
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="h-16 w-16 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl bg-white/10 shadow-xl ring-2"
                style={{ '--tw-ring-color': 'rgba(255,255,255,.4)' }}>
                {logo ? (
                  <img src={logo} alt={name} className="h-full w-full object-contain p-1.5 sm:p-2" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex' }} />
                ) : null}
                <div className={`h-full w-full items-center justify-center text-2xl text-white/80 sm:text-3xl ${logo ? 'hidden' : 'flex'}`}>
                  <Shield className="h-8 w-8 sm:h-10 sm:w-10 opacity-60" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[.18em]"
                    style={{ color: onPrimary === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(6,7,10,.7)' }}
                  >
                    {t('team.profile')}
                  </p>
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
                  {leagueName && (
                    <span className="inline-flex items-center gap-1">
                      <Grid3x3 className="h-3.5 w-3.5" />{leagueName}
                    </span>
                  )}
                  {country && (
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3.5 w-3.5" />{country}
                    </span>
                  )}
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
                  {busy ? t('common.savingEllipsis') : following ? t('common.following') : t('common.follow')}
                </button>
              )}
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* ============= QUICK STAT TILES ============= */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={Grid3x3} label={t('team.league')} value={leagueName || '—'} accent={primary} />
        <StatTile icon={Calendar} label={t('team.season')} value={latestSeason || '—'} accent={primary} />
        <StatTile icon={Flag} label={t('team.country')} value={country || '—'} accent={primary} />
        <StatTile icon={Users} label={t('team.seasons')} value={ranks.length || '—'} accent={primary} />
      </div>

      {/* ============= TEAM INFORMATION ============= */}
      <SectionCard icon={Info} title={t('team.teamInformation')} accent={primary}>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [t('team.teamName'), name],
            [t('team.country'), country],
            [t('team.league'), leagueName],
            [t('team.season'), latestSeason],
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

      {/* ============= NEXT & LAST MATCH ============= */}
      <div className="grid gap-5 lg:grid-cols-2">
        {nextMatch && (
          <SectionCard icon={Calendar} title={t('team.nextMatch')} accent={primary}>
            <MatchCard m={nextMatch} onClick={(mid) => nav(`/match/${mid}`)} teamId={id} accent={primary} />
          </SectionCard>
        )}
        {lastMatch && (
          <SectionCard icon={Activity} title={t('team.lastMatch')} accent={primary}>
            <MatchCard m={lastMatch} onClick={(mid) => nav(`/match/${mid}`)} teamId={id} accent={primary} />
          </SectionCard>
        )}
      </div>

      {/* ============= SEASON PERFORMANCE ============= */}
      {sortedRanks.length > 0 && (
        <SectionCard
          icon={BarChart2}
          title={t('team.seasonPerformance')}
          accent={primary}
          action={latestSeason ? (
            <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-medium text-[var(--color-muted)]">{latestSeason}</span>
          ) : null}
        >
          <RecentForm ranks={ranks} accent={primary} />
        </SectionCard>
      )}

      {/* ============= WIN/DRAW/LOSS ============= */}
      {sortedRanks.length > 0 && latestStats && (
        <SectionCard icon={Target} title={t('team.latestSeasonResults')} accent={primary}>
          <WDLDonut
            wins={latestStats.wins || 0}
            draws={latestStats.draws || 0}
            losses={latestStats.loss || 0}
            accent={primary}
          />
        </SectionCard>
      )}

      {/* ============= POSITION HISTORY CHART ============= */}
      {ranks.length >= 2 && (
        <SectionCard
          icon={TrendingUp}
          title={t('team.leaguePositionHistory')}
          accent={primary}
          action={<span className="text-xs text-[var(--color-muted)]">{t('team.seasons', { count: ranks.length })}</span>}
        >
          <PositionHistoryChart ranks={ranks} accent={primary} teamName={name} />
        </SectionCard>
      )}

      {/* ============= SEASON STATS BARS ============= */}
      {ranks.length > 0 && (
        <SectionCard icon={BarChart2} title={t('team.seasonStatistics')} accent={primary}>
          <SeasonStatsBars ranks={ranks} accent={primary} />
        </SectionCard>
      )}

      {/* ============= RECENT MATCHES ============= */}
      {allLastMatches.length > 0 && (
        <SectionCard
          icon={Activity}
          title={t('team.recentMatches')}
          accent={primary}
          action={<span className="text-xs text-[var(--color-muted)]">{t('common.matches', { count: allLastMatches.length })}</span>}
        >
          <div className="space-y-1.5">
            {allLastMatches.slice(0, 8).map((m, i) => (
              <MatchCard key={m?.id || i} m={m} onClick={(mid) => nav(`/match/${mid}`)} teamId={id} accent={primary} />
            ))}
          </div>
        </SectionCard>
      )}

      {/* ============= TRANSFERS ============= */}
      {totalTransfers > 0 && (
        <SectionCard
          icon={Repeat}
          title={t('team.transfers')}
          accent={primary}
          action={<span className="text-xs text-[var(--color-muted)]">{totalTransfers === 1 ? t('team.transferCount', { count: totalTransfers }) : t('team.transferCountPlural', { count: totalTransfers })}</span>}
        >
          {outgoing.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--color-muted)]">
                {t('team.playersOut', { count: outgoing.length })}
              </p>
              <div className="space-y-1.5">
                {outgoing.map((tr, i) => <TransferRow key={tr?.playerId || i} transfer={tr} teamId={id} accent={primary} />)}
              </div>
            </div>
          )}
          {incoming.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--color-muted)]">
                {t('team.playersIn', { count: incoming.length })}
              </p>
              <div className="space-y-1.5">
                {incoming.map((tr, i) => <TransferRow key={tr?.playerId || i} transfer={tr} teamId={id} accent={primary} />)}
              </div>
            </div>
          )}
        </SectionCard>
      )}

      {/* ============= TROPHIES ============= */}
      <SectionCard icon={Award} title={t('team.trophies')} accent={primary}>
        <TrophyList trophies={trophies} accent={primary} />
      </SectionCard>

      {/* ============= COACH HISTORY ============= */}
      {coaches.length > 0 && (
        <SectionCard icon={Users} title={t('team.coachHistory')} accent={primary}>
          <CoachHistoryTable coaches={coaches} accent={primary} />
        </SectionCard>
      )}

      {/* ============= POSITION DETAILS TABLE ============= */}
      {ranks.length > 0 && (
        <SectionCard icon={Shield} title={t('team.leaguePositionDetails')} accent={primary}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/5 text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
                  <th className="py-2 pr-3 font-semibold">{t('player.season')}</th>
                  <th className="px-3 py-2 font-semibold">{t('team.league')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('team.pos')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('team.w')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('team.d')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('team.l')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('team.pts')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedRanks.slice(0, 16).map((r, i) => (
                  <tr key={i} className="border-b border-white/[.03] last:border-0">
                    <td className="py-2 pr-3 font-medium">{r.seasonName || '—'}</td>
                    <td className="px-3 py-2 text-[var(--color-muted)]">{r.tournamentName || '—'}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold" style={{ color: r.position <= 3 ? primary : 'var(--color-white)' }}>{r.position}<span className="text-[var(--color-muted-dim)]">/{r.numberOfTeams}</span></td>
                    <td className="px-3 py-2 text-right font-mono" style={{ color: primary }}>{r.stats?.wins ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">{r.stats?.draws ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono text-[var(--color-red)]">{r.stats?.loss ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold">{r.stats?.points ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  )
}
