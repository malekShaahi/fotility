import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Calendar, Search as SearchIcon, User, Grid3x3, X,
  ChevronRight, ChevronLeft, Home, History,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/services/api'
import GlassCard from '@/components/ui/GlassCard'
import ErrorState from '@/components/ui/ErrorState'
import Countdown from '@/components/ui/Countdown'
import { friendlyMessage } from '@/utils/friendlyError'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { playerImageUrl } from '@/utils/images'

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
  const { language, t } = useLanguage()
  const id = idOf(p)
  const name = getLocalizedName({ name: p?.name || p?.playerName, nameFa: p?.nameFa }, language) || t('common.unknownPlayer')
  const sub = p?.teamName || p?.team?.name || p?.position || p?.positionName || ''
  // FotMob photo by id first-class, API field only as a backup.
  const img = playerImageUrl(id) || imageOf(p)
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-start transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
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
  const { language, t } = useLanguage()
  const id = m?.matchId ?? m?.id
  const home = m?.homeTeam || m?.home || {}
  const away = m?.awayTeam || m?.away || {}
  const homeName = getLocalizedName(home, language) || t('prediction.home')
  const awayName = getLocalizedName(away, language) || t('prediction.away')
  const leagueName = m?.leagueName || m?.league?.name || ''
  const score = m?.scoreStr || (m?.homeScore != null && m?.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '')
  const kickoff = m?.utcTime || m?.kickoff || m?.time?.utcTime
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-start transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-500/[.08] text-[var(--color-emerald)]">
        <Calendar />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {homeName} <span className="text-[var(--color-muted)]">{t('match.vs')}</span> {awayName}
        </span>
        <span className="block truncate text-xs text-[var(--color-muted)]">
          {leagueName}{leagueName && kickoff ? ' · ' : ''}{kickoff ? (score ? new Date(kickoff).toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) : <Countdown kickoff={kickoff} fallback={new Date(kickoff).toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })} />) : ''}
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
  const { t } = useLanguage()
  const id = l?.id ?? l?.leagueId
  const name = l?.name || l?.leagueName || t('searchx.unknown')
  const meta = [l?.ccode, l?.shortName].filter(Boolean).join(' · ')
  const logo = id ? `https://images.fotmob.com/image_resources/logo/teamlogo/${id}_small.png` : ''
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-start transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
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

function TeamRow({ team, onOpen }) {
  const { language, t } = useLanguage()
  const id = team?.id ?? team?.teamId
  const name = getLocalizedName({ name: team?.name || team?.teamName, nameFa: team?.nameFa }, language) || t('common.unknownTeam')
  const logo = teamLogoOf(team)
  const sub = [team?.country, team?.primaryLeagueName].filter(Boolean).join(' · ')
  return (
    <button
      disabled={!id}
      onClick={() => id && onOpen(id)}
      className="group flex w-full items-center gap-3 rounded-2xl glass px-3 py-3 text-start transition hover:border-white/15 hover:bg-white/[.03] disabled:opacity-60"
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
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active
          ? 'border-[var(--color-emerald)]/50 bg-[var(--color-primary-a14)] text-[var(--color-emerald)]'
          : 'border-white/10 bg-white/[.035] text-[var(--color-muted)] hover:border-white/20 hover:text-[var(--color-white)]'
      }`}
    >
      {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      <span>{label}</span>
      {count > 0 && (
        <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${active ? 'bg-[var(--color-emerald)]/20' : 'bg-white/5'}`}>
          {count}
        </span>
      )}
    </button>
  )
}

function SectionHeader({ icon: Icon, title, count }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Icon className="h-4 w-4 text-[var(--color-emerald)]" aria-hidden="true" />
      <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--color-muted)]">{title}</h2>
      <span className="text-xs text-[var(--color-muted-dim)]">· {count}</span>
    </div>
  )
}

// ── Recent searches (stored on this device only) ──
const RECENT_KEY = 'fotility.recentSearches'
const MAX_RECENT = 6
const readRecent = () => {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch { return [] }
}
const writeRecent = (list) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)) } catch { /* storage unavailable */ } }

const EMPTY = { players: [], matches: [], leagues: [], teams: [] }

export default function Search() {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('name') || '')
  const [results, setResults] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('all')
  const [recent, setRecent] = useState(readRecent)
  const nav = useNavigate()
  const request = useRef(0)
  const controller = useRef(null)

  const trimmed = q.trim()
  const tooShort = trimmed.length > 0 && trimmed.length < MIN_QUERY_LENGTH

  const search = useCallback((query) => {
    const id = ++request.current
    controller.current?.abort()
    const value = query.trim()
    if (value.length < MIN_QUERY_LENGTH) {
      setResults(EMPTY); setError(''); setLoading(false); return
    }
    const abort = new AbortController()
    controller.current = abort
    setLoading(true); setError('')
    api.searchAll(value, SEARCH_LIMIT, abort.signal)
      .then((r) => { if (id === request.current) setResults(r || EMPTY) })
      .catch((e) => {
        if (e?.name === 'AbortError' || id !== request.current) return
        setResults(EMPTY); setError(friendlyMessage(e, t('searchx.failed')))
      })
      .finally(() => { if (id === request.current) setLoading(false) })
  }, [t])

  useEffect(() => {
    const timer = setTimeout(() => search(q), 350)
    return () => clearTimeout(timer)
  }, [q, search])

  useEffect(() => () => controller.current?.abort(), [])

  const remember = (query) => {
    const value = (query || '').trim()
    if (value.length < MIN_QUERY_LENGTH) return
    const next = [value, ...readRecent().filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, MAX_RECENT)
    writeRecent(next); setRecent(next)
  }
  const removeRecent = (value) => { const next = recent.filter((item) => item !== value); writeRecent(next); setRecent(next) }
  const clearRecent = () => { writeRecent([]); setRecent([]) }

  const counts = useMemo(() => ({
    players: results.players.length,
    matches: results.matches.length,
    leagues: results.leagues.length,
    teams: results.teams.length,
  }), [results])
  const total = counts.players + counts.matches + counts.leagues + counts.teams
  const show = (key) => tab === 'all' || tab === key

  const open = (path) => { remember(q); nav(path) }
  const openPlayer = (id) => open(`/player/${id}`)
  const openMatch = (id) => open(`/match/${id}`)
  const openLeague = (id) => open(`/leagues/${id}`)
  const openTeam = (id) => open(`/team/${id}`)

  const hasQuery = trimmed.length >= MIN_QUERY_LENGTH
  const shownCount = tab === 'all' ? total : counts[tab]

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-white)]"
      >
        <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t('common.back')}
      </button>

      <div className="mb-4">
        <h1 className="large-title">{t('pages.search')}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t('pages.searchSubtitle')}</p>
      </div>

      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); setParams(trimmed ? { name: trimmed } : {}); remember(q); search(q) }}
        className="mb-3 flex items-center gap-2 rounded-2xl glass px-4 py-2 focus-within:border-[var(--color-emerald)]/50"
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
        <input
          type="search"
          enterKeyHint="search"
          aria-label={t('search.placeholder')}
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          className="min-h-11 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--color-muted-dim)]"
        />
        {q && (
          <button type="button" aria-label={t('searchx.clear')} onClick={() => setQ('')} className="grid h-10 w-10 place-items-center rounded-full text-[var(--color-muted)] hover:bg-white/10 hover:text-[var(--color-white)]">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </form>

      {/* Too-short hint: people used to see nothing at all until the 3rd letter. */}
      {tooShort && (
        <p className="mb-4 px-1 text-sm text-[var(--color-muted)]" role="status">{t('searchx.typeMore', { count: MIN_QUERY_LENGTH })}</p>
      )}

      {/* Result-type tabs: one active at a time ("All" by default). The old toggle
          chips were all "on" at once, so tapping "Players" HID players. */}
      {hasQuery && (loading || total > 0) && (
        <div role="tablist" aria-label={t('pages.search')} className="scrollbar-none -mx-4 mb-5 flex items-center gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <FilterPill active={tab === 'all'} onClick={() => setTab('all')} label={t('searchx.tabAll')} count={total} />
          {FILTERS.map((f) => (
            <FilterPill key={f.key} active={tab === f.key} onClick={() => setTab(f.key)} icon={f.icon} label={t(f.labelKey)} count={counts[f.key]} />
          ))}
        </div>
      )}

      {/* Start screen: recent searches + a way to browse without typing */}
      {!trimmed && (
        <div className="space-y-6">
          {recent.length > 0 && (
            <section aria-labelledby="recent-heading">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="recent-heading" className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--color-muted)]">{t('searchx.recent')}</h2>
                <button type="button" onClick={clearRecent} className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-[var(--color-emerald)] hover:underline">{t('searchx.clearRecent')}</button>
              </div>
              <ul className="space-y-1">
                {recent.map((item) => (
                  <li key={item} className="flex items-center gap-1 rounded-xl hover:bg-white/5">
                    <button type="button" onClick={() => setQ(item)} className="flex min-h-11 flex-1 items-center gap-3 px-3 text-start text-sm">
                      <History className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                      <span className="truncate">{item}</span>
                    </button>
                    <button type="button" onClick={() => removeRecent(item)} aria-label={t('searchx.removeRecent', { query: item })} className="grid h-11 w-11 shrink-0 place-items-center text-[var(--color-muted)] hover:text-[var(--color-white)]">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <GlassCard className="p-8 text-center" tilt={false}>
            <SearchIcon className="mx-auto mb-3 h-7 w-7 text-[var(--color-muted)]" aria-hidden="true" />
            <p className="font-display text-lg font-semibold">{t('searchx.startTitle')}</p>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{t('searchx.startHint')}</p>
            <Link to="/leagues" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">{t('searchx.browseLeagues')}</Link>
          </GlassCard>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-3" aria-busy="true">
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
      {!loading && error && <ErrorState title={t('searchx.failed')} message={error} onRetry={() => search(q)} />}

      {/* Empty state */}
      {!loading && !error && hasQuery && shownCount === 0 && (
        <GlassCard className="p-10 text-center" tilt={false}>
          <SearchIcon className="mx-auto mb-3 h-7 w-7 text-[var(--color-muted)]" aria-hidden="true" />
          <p className="text-sm text-[var(--color-muted)]">{t('search.noResultsFor', { query: trimmed })}</p>
          {tab !== 'all' && total > 0 && (
            <button type="button" onClick={() => setTab('all')} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-emerald)] hover:underline">
              {t('search.showAll')}
            </button>
          )}
        </GlassCard>
      )}

      {/* Results */}
      {!loading && !error && hasQuery && shownCount > 0 && (
        <div className="space-y-6" aria-live="polite">
          {show('teams') && counts.teams > 0 && (
            <section>
              <SectionHeader icon={Home} title={t('common.teamsSection')} count={counts.teams} />
              <div className="space-y-2">
                {results.teams.map((team, i) => <TeamRow key={(team?.id || team?.teamId) || i} team={team} onOpen={openTeam} />)}
              </div>
            </section>
          )}

          {show('players') && counts.players > 0 && (
            <section>
              <SectionHeader icon={User} title={t('common.playersSection')} count={counts.players} />
              <div className="space-y-2">
                {results.players.map((p, i) => <PlayerRow key={idOf(p) || i} p={p} onOpen={openPlayer} />)}
              </div>
            </section>
          )}

          {show('matches') && counts.matches > 0 && (
            <section>
              <SectionHeader icon={Calendar} title={t('common.matchesSection')} count={counts.matches} />
              <div className="space-y-2">
                {results.matches.map((m, i) => <MatchRow key={m?.matchId || m?.id || i} m={m} onOpen={openMatch} />)}
              </div>
            </section>
          )}

          {show('leagues') && counts.leagues > 0 && (
            <section>
              <SectionHeader icon={Grid3x3} title={t('common.leaguesSection')} count={counts.leagues} />
              <div className="space-y-2">
                {results.leagues.map((l, i) => <LeagueRow key={(l?.id || l?.leagueId) || i} l={l} onOpen={openLeague} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
