import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CircleAlert, Calendar, Search as SearchIcon, User, Grid3x3, X,
  ChevronRight, ChevronLeft, Home,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/services/api'
import GlassCard from '@/components/ui/GlassCard'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'

const idOf = (p) => p?.playerId ?? p?.id ?? p?._id
// Player images are served from the playerIcon field. Some payloads omit the
// ".png" suffix, others include it — handle both transparently.
const imageOf = (p) => {
  const raw = p?.playerIcon || p?.imageUrl || p?.image || p?.photo || p?.playerImage || p?.imagePath
  if (!raw) return ''
  if (typeof raw !== 'string') return ''
  // If the URL already ends with an extension, leave it alone.
  if (/.(png|jpe?g|webp|gif|svg)$/i.test(raw)) return raw
  // Otherwise append .png (fotmob convention).
  return `${raw}.png`
}

// Team logo from team data
const teamLogoOf = (t) => {
  if (t?.teamLogo) return t.teamLogo
  const id = t?.id ?? t?.teamId
  if (id) return `https://images.fotmob.com/image_resources/logo/teamlogo/${id}.png`
  return ''
}

const MIN_QUERY_LENGTH = 3
const SEARCH_LIMIT = 10

const FILTERS = [
  { key: 'players', labelKey: 'search.players', icon: User },
  { key: 'matches', labelKey: 'search.matches', icon: Calendar },
  { key: 'leagues', labelKey: 'search.leagues', icon: Grid3x3 },
  { key: 'teams', labelKey: 'search.teams', icon: Home },
]

function PlayerRow({ p, onOpen }) {
  const { language } = useLanguage()
  const id = idOf(p)
  const name = getLocalizedName({ name: p?.name || p?.playerName, nameFa: p?.nameFa }, language) || t('common.unknownPlayer')
  const sub = p?.teamName || p?.team?.name || p?.position || p?.positionName || ''
  const img = imageOf(p)
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-left transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
    >
      <span className="relative shrink-0">
        {img ? (
          <img
            src={img}
            alt=""
            loading="lazy"
            className="h-11 w-11 rounded-full object-cover bg-white/5 ring-1 ring-white/5"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              e.currentTarget.nextSibling?.style?.removeProperty?.('display')
            }}
          />
        ) : null}
        <span
          className={`grid h-11 w-11 place-items-center rounded-full bg-white/5 text-[var(--color-muted)] ${img ? 'hidden' : ''}`}
        >
          <User />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        {sub && <span className="block truncate text-xs text-[var(--color-muted)]">{sub}</span>}
      </span>
      <ChevronRight className="shrink-0 text-[var(--color-muted-dim)] transition group-hover:text-[var(--color-emerald)] rtl:-scale-x-100" />
    </button>
  )
}

function MatchRow({ m, onOpen }) {
  const { language } = useLanguage()
  const id = m?.matchId ?? m?.id
  const home = m?.homeTeam || m?.home || {}
  const away = m?.awayTeam || m?.away || {}
  const homeName = getLocalizedName(home, language) || t('common.home', 'Home')
  const awayName = getLocalizedName(away, language) || t('common.away', 'Away')
  const leagueName = m?.leagueName || m?.league?.name || ''
  const score = m?.scoreStr || (m?.homeScore != null && m?.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '')
  const kickoff = m?.utcTime || m?.kickoff || m?.time?.utcTime
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-left transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-500/[.08] text-[var(--color-emerald)]">
        <Calendar />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {homeName} <span className="text-[var(--color-muted)]">vs</span> {awayName}
        </span>
        <span className="block truncate text-xs text-[var(--color-muted)]">
          {leagueName}{leagueName && kickoff ? ' · ' : ''}{kickoff ? new Date(kickoff).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''}
        </span>
      </span>
      {score && (
        <span className="shrink-0 rounded-lg bg-white/5 px-2 py-1 font-mono text-xs font-semibold">
          {score}
        </span>
      )}
      <ChevronRight className="shrink-0 text-[var(--color-muted-dim)] transition group-hover:text-[var(--color-emerald)] rtl:-scale-x-100" />
    </button>
  )
}

function LeagueRow({ l, onOpen }) {
  const id = l?.id ?? l?.leagueId
  const name = l?.name || l?.leagueName || t('common.unknown')
  const meta = [l?.ccode, l?.shortName].filter(Boolean).join(' · ')
  const logo = id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${id}_small.png` : ''
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-left transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[.04] ring-1 ring-white/5">
        {logo ? (
          <img
            src={logo}
            alt=""
            loading="lazy"
            className="h-7 w-7 object-contain"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ) : (
          <Grid3x3 className="text-[var(--color-muted)]" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        {meta && <span className="block truncate text-xs text-[var(--color-muted)]">{meta}</span>}
      </span>
      <ChevronRight className="shrink-0 text-[var(--color-muted-dim)] transition group-hover:text-[var(--color-emerald)] rtl:-scale-x-100" />
    </button>
  )
}

function TeamRow({ t: team, onOpen }) {
  const { language } = useLanguage()
  const id = team?.id ?? team?.teamId
  const name = getLocalizedName({ name: team?.name || team?.teamName, nameFa: team?.nameFa }, language) || t('common.unknownTeam')
  const logo = teamLogoOf(team)
  const sub = [team?.country, team?.primaryLeagueName].filter(Boolean).join(' · ')
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-left transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
    >
      <span className="relative shrink-0 grid h-11 w-11 place-items-center rounded-2xl bg-white/[.04] ring-1 ring-white/5">
        {logo ? (
          <img
            src={logo}
            alt=""
            loading="lazy"
            className="h-7 w-7 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              e.currentTarget.nextSibling?.style?.removeProperty?.('display')
            }}
          />
        ) : null}
        <Home
          className={`absolute text-[var(--color-muted)] ${logo ? 'hidden' : ''}`}
          style={logo ? { display: 'none' } : undefined}
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        {sub && <span className="block truncate text-xs text-[var(--color-muted)]">{sub}</span>}
      </span>
      <ChevronRight className="shrink-0 text-[var(--color-muted-dim)] transition group-hover:text-[var(--color-emerald)] rtl:-scale-x-100" />
    </button>
  )
}

function FilterPill({ active, onClick, icon: Icon, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? 'border-[var(--color-emerald)]/40 bg-[var(--color-primary-a12)] text-[var(--color-emerald)]'
          : 'border-white/10 bg-white/[.035] text-[var(--color-muted)] hover:border-white/20 hover:text-white'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
      {count > 0 && (
        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-[var(--color-emerald)]/20' : 'bg-white/5'}`}>
          {count}
        </span>
      )}
    </button>
  )
}

function SectionHeader({ icon: Icon, title, count }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Icon className="h-4 w-4 text-[var(--color-emerald)]" />
      <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--color-muted)]">{title}</h2>
      <span className="text-xs text-[var(--color-muted-dim)]">· {count}</span>
    </div>
  )
}

export default function Search() {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('name') || '')
  const [results, setResults] = useState({ players: [], matches: [], leagues: [], teams: [] })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState({ players: true, matches: true, leagues: true, teams: true })
  const nav = useNavigate()
  const request = useRef(0)

  const search = useCallback((query) => {
    const id = ++request.current
    const trimmed = query.trim()
    if (!trimmed || trimmed.length < MIN_QUERY_LENGTH) {
      setResults({ players: [], matches: [], leagues: [], teams: [] }); setError(''); setLoading(false); return
    }
    setLoading(true); setError('')
    api.searchAll(trimmed, SEARCH_LIMIT)
      .then((r) => { if (id === request.current) setResults(r || { players: [], matches: [], leagues: [], teams: [] }) })
      .catch((e) => { if (id === request.current) { setResults({ players: [], matches: [], leagues: [], teams: [] }); setError(e.message || 'Search failed.') } })
      .finally(() => id === request.current && setLoading(false))
  }, [])

  useEffect(() => {
    if (q.trim().length > 0 && q.trim().length < MIN_QUERY_LENGTH) {
      setResults({ players: [], matches: [], leagues: [], teams: [] }); setError(''); setLoading(false)
      return
    }
    const t = setTimeout(() => search(q), 400)
    return () => clearTimeout(t)
  }, [q, search])

  const counts = useMemo(() => ({
    players: results.players.length,
    matches: results.matches.length,
    leagues: results.leagues.length,
    teams: results.teams.length,
  }), [results])

  const totalShown = (active.players ? counts.players : 0) + (active.matches ? counts.matches : 0) + (active.leagues ? counts.leagues : 0) + (active.teams ? counts.teams : 0)

  const openPlayer = (id) => nav(`/player/${id}`)
  const openMatch = (id) => nav(`/match/${id}`)
  const openLeague = (id) => nav(`/leagues/${id}`)
  const openTeam = (id) => nav(`/team/${id}`)

  const toggle = (key) => setActive((a) => ({ ...a, [key]: !a[key] }))
  const allOff = !active.players && !active.matches && !active.leagues && !active.teams
  const enableAll = () => setActive({ players: true, matches: true, leagues: true, teams: true })

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={() => nav(-1)}
        className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-white)] mb-4 transition-colors"
      >
        <ChevronLeft className="w-4 h-4 rtl:-scale-x-100" /> {t('common.back')}
      </button>

      <div className="mb-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Search</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">Find players, teams, matches and leagues across the football universe.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setParams(q.trim() ? { name: q.trim() } : {}); search(q) }}
        className="mb-4 flex items-center gap-2 rounded-2xl glass px-4 py-3"
      >
        <SearchIcon className="text-[var(--color-muted)]" />
        <input
          type="search"
          aria-label="Search players, teams, matches and leagues"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--color-muted-dim)]"
        />
        {q && (
          <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="rounded-full p-1 text-[var(--color-muted)] hover:bg-white/10 hover:text-white">
            <X />
          </button>
        )}
      </form>

      {/* Filter pills */}
      {(loading || counts.players || counts.matches || counts.leagues || counts.teams) ? (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <FilterPill
              key={f.key}
              active={active[f.key]}
              onClick={() => toggle(f.key)}
              icon={f.icon}
              label={t(f.labelKey)}
              count={counts[f.key]}
            />
          ))}
          {allOff && (
            <button onClick={enableAll} className="text-xs font-semibold text-[var(--color-emerald)] hover:underline">
              {t('search.showAll')}
            </button>
          )}
        </div>
      ) : null}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl glass p-3">
              <div className="skeleton h-11 w-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-1/3" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <GlassCard className="p-8 text-center" tilt={false}>
          <CircleAlert className="mx-auto mb-2 text-xl text-[var(--color-red)]" />
          <p className="text-sm text-[var(--color-muted)]">{error}</p>
          <button onClick={() => search(q)} className="mt-3 text-sm font-semibold text-[var(--color-emerald)] hover:underline">
            Try again
          </button>
        </GlassCard>
      )}

      {/* Empty state */}
      {!loading && !error && q && totalShown === 0 && (
        <GlassCard className="p-10 text-center" tilt={false}>
          <SearchIcon className="mx-auto mb-3 text-2xl text-[var(--color-muted)]" />
          <p className="text-sm text-[var(--color-muted)]">
            {allOff ? t('search.enableFilter') : t('search.noResultsFor', { query: q })}
          </p>
          {allOff && (
            <button onClick={enableAll} className="mt-3 text-sm font-semibold text-[var(--color-emerald)] hover:underline">
              Show all categories
            </button>
          )}
        </GlassCard>
      )}

      {/* Results */}
      {!loading && !error && (
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${q}-${active.players}-${active.matches}-${active.leagues}-${active.teams}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {active.players && counts.players > 0 && (
                <section>
                  <SectionHeader icon={User} title={t('common.playersSection')} count={counts.players} />
                  <div className="space-y-2">
                    {results.players.map((p, i) => <PlayerRow key={idOf(p) || i} p={p} onOpen={openPlayer} />)}
                  </div>
                </section>
              )}

              {active.teams && counts.teams > 0 && (
                <section>
                  <SectionHeader icon={Home} title={t('common.teamsSection')} count={counts.teams} />
                  <div className="space-y-2">
                    {results.teams.map((t, i) => <TeamRow key={(t?.id || t?.teamId) || i} t={t} onOpen={openTeam} />)}
                  </div>
                </section>
              )}

              {active.matches && counts.matches > 0 && (
                <section>
                  <SectionHeader icon={Calendar} title={t('common.matchesSection')} count={counts.matches} />
                  <div className="space-y-2">
                    {results.matches.map((m, i) => <MatchRow key={m?.matchId || m?.id || i} m={m} onOpen={openMatch} />)}
                  </div>
                </section>
              )}

              {active.leagues && counts.leagues > 0 && (
                <section>
                  <SectionHeader icon={Grid3x3} title={t('common.leaguesSection')} count={counts.leagues} />
                  <div className="space-y-2">
                    {results.leagues.map((l, i) => <LeagueRow key={(l?.id || l?.leagueId) || i} l={l} onOpen={openLeague} />)}
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
