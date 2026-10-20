import { useEffect, useState } from 'react'
import { useParams, useLocation, Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CalendarX, ChartColumn, Trophy } from 'lucide-react'
import { api } from '@/services/api'
import { mapMatch, mapLeagueTable, mapLeague } from '@/services/mappers'
import { sortMatchesByPriority } from '@/utils/dateGroups'
import GlassCard from '@/components/ui/GlassCard'
import MatchCard from '@/components/ui/MatchCard'
import StandingsTable from '@/components/sections/StandingsTable'
import PlayoffBracket from '@/components/league/PlayoffBracket'
import { useLanguage } from '@/context/LanguageContext'
import useDocumentMeta from '@/hooks/useDocumentMeta'

// Knockout-stage round codes in bracket order. Group-stage matches use plain
// numeric round codes ("1", "2", "3"...) and are excluded from the bracket.
const KNOCKOUT_ORDER = ['1/16', '1/8', '1/4', '1/2', 'bronze', 'final']

// Display-friendly names for knockout rounds


export default function LeagueDetails() {
  const { t } = useLanguage()
  const { id } = useParams()
  const location = useLocation()
  const [data, setData] = useState(null)
  const [leagueMeta, setLeagueMeta] = useState(location.state?.league || null)
  const [tab, setTab] = useState('matches')
  const [matchPage, setMatchPage] = useState(1)
  const MATCHES_PER_PAGE = 10
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setData(null)
    setLoading(true)
    api
      .getLeagueDetail(id)
      .then((r) => {
        if (!alive) return
        // Try both possible key names from backend
        const result = r?.result ?? r?.resualt ?? r?.data ?? null
        setData(result)
      })
      .catch(() => {
        if (alive) setData(null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    if (!location.state?.league) {
      api.getLeagues().then((r) => {
        if (!alive) return
        const found = (r?.leagueData || []).map(mapLeague).find((l) => String(l.id ?? l.leagueId) === String(id))
        if (found) setLeagueMeta(found)
      })
    }
    return () => {
      alive = false
    }
  }, [id])

  const seoLeague = leagueMeta?.name
  useDocumentMeta(
    seoLeague ? t('seo.leagueTitle', { name: seoLeague }) : undefined,
    seoLeague ? t('seo.leagueDescription', { name: seoLeague }) : undefined,
  )

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-4 w-16 rounded bg-[var(--color-surface-2)]" />
        <div className="h-8 w-56 rounded bg-[var(--color-surface-2)]" />
        <div className="h-10 w-72 rounded-xl bg-[var(--color-surface-2)]" />
        <div className="h-40 rounded-3xl bg-[var(--color-surface-2)]" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="py-20 text-center">
        <ChevronLeft className="w-5 h-5 mx-auto mb-4 text-[var(--color-muted)]" />
        <p className="text-sm text-[var(--color-muted)]">Could not load league data.</p>
        <Link to="/leagues" className="text-sm text-[var(--color-emerald)] hover:underline mt-2 inline-block">
          Back to leagues
        </Link>
      </div>
    )
  }

  const rawMatches = data?.matchData ?? []
  const matches = rawMatches.map(mapMatch).filter(Boolean)
  const tables = mapLeagueTable(data?.tableData)
  const season = data?.tableData?.season

  // Build playoffs from rawMatches (existing logic)
  const playoffs = KNOCKOUT_ORDER
    .map((code) => {
      const idxs = []
      rawMatches.forEach((raw, i) => {
        if (raw?.round === code) idxs.push(i)
      })
      if (!idxs.length) return null
      return {
        code,
        stage: ({ '1/16': t('round.roundOf16'), '1/8': t('round.quarterFinals'), '1/4': t('round.semiFinals'), '1/2': t('round.semiFinals'), bronze: t('round.thirdPlace'), final: t('round.finalLabel') })[code] || rawMatches[idxs[0]]?.roundName || code,
        matches: idxs.map((i) => matches[i]),
      }
    })
    .filter(Boolean)

  // Also check for playOffsData from the backend
  const playOffsRaw = data?.playOffsData
  let playoffsFromApi = []
  if (Array.isArray(playOffsRaw) && playOffsRaw.length > 0) {
    playoffsFromApi = playOffsRaw.map((round) => {
      const roundMatches = (round?.matchData || []).map(mapMatch).filter(Boolean)
      return {
        code: round?.roundCode || round?.round || '',
        stage: (() => { const code = round?.roundCode; const labels = { '1/16': t('round.roundOf16'), '1/8': t('round.quarterFinals'), '1/4': t('round.semiFinals'), '1/2': t('round.semiFinals'), bronze: t('round.thirdPlace'), final: t('round.finalLabel') }; return labels[code] || round?.roundName || round?.round || t('round.playoff') })(),
        matches: roundMatches,
      }
    }).filter((r) => r.matches.length > 0)
  }

  const hasPlayoffs = playoffs.length > 0 || playoffsFromApi.length > 0
  const showPlayoffsTab = hasPlayoffs || data?.playOffsData != null

  return (
    <div>
      <Link to="/leagues" className="inline-flex items-center gap-1 mb-5 text-sm text-[var(--color-muted)] hover:text-[var(--color-white)] transition-colors">
        <ChevronLeft className="w-4 h-4 rtl:-scale-x-100" /> {t('common.back')}
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{leagueMeta?.name || `League #${id}`}</h1>
        <p className="text-sm text-[var(--color-muted)] mt-1">
          {leagueMeta?.country ? `${leagueMeta.country} · ` : ''}
          {season ? `Season ${season}` : ''}
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        {['matches', 'table', ...(showPlayoffsTab ? ['playoffs'] : [])].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2 rounded-xl capitalize text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: tab === t ? 'var(--color-primary-a14)' : 'color-mix(in srgb, var(--color-white) 6%, transparent)',
              border: `1px solid ${tab === t ? 'var(--color-primary-a35)' : 'transparent'}`,
              color: tab === t ? 'var(--color-emerald)' : 'var(--color-muted)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'matches' && (() => {
        const sorted = sortMatchesByPriority(matches)
        const totalPages = Math.max(1, Math.ceil(sorted.length / MATCHES_PER_PAGE))
        const safePage = Math.min(matchPage, totalPages)
        const paged = sorted.slice((safePage - 1) * MATCHES_PER_PAGE, safePage * MATCHES_PER_PAGE)
        return (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {sorted.length ? (
                paged.map((m) => <MatchCard key={m.id} match={m} />)
              ) : (
                <GlassCard className="p-6 text-center text-sm text-[var(--color-muted)]">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
                    <CalendarX className="w-5 h-5 text-[var(--color-muted)]" />
                  </div>
                  No matches found
                </GlassCard>
              )}
            </div>
            {sorted.length > MATCHES_PER_PAGE && (
              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={() => setMatchPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
                >
                  <ChevronLeft className="w-4 h-4 rtl:-scale-x-100" /> {t('common.previous')}
                </button>
                <span className="text-xs text-[var(--color-muted-dim)]">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setMatchPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[.08]"
                >
                  {t('common.next')} <ChevronRight className="w-4 h-4 rtl:-scale-x-100" />
                </button>
              </div>
            )}
          </>
        )
      })()}

      {tab === 'table' && (
        <div className="space-y-5">
          {tables.length ? (
            tables.map((t) => (
              <div key={t.groupName}>
                <h3 className="text-sm font-semibold mb-2">{t.groupName}</h3>
                <StandingsTable rows={t.standings} />
              </div>
            ))
          ) : (
            <GlassCard className="p-6 text-center text-sm text-[var(--color-muted)]">
              <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
                <ChartColumn className="w-5 h-5 text-[var(--color-muted)]" />
              </div>
              No table available
            </GlassCard>
          )}
        </div>
      )}

      {tab === 'playoffs' && (
        <>
          {/* Prefer playOffsData from API, fall back to round-based extraction */}
          {playoffsFromApi.length > 0 ? (
            <PlayoffBracket playoffs={playoffsFromApi} />
          ) : playoffs.length > 0 ? (
            <PlayoffBracket playoffs={playoffs} />
          ) : (
            <GlassCard className="p-6 text-center text-sm text-[var(--color-muted)]">
              <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
                <Trophy className="w-5 h-5 text-[var(--color-muted)]" />
              </div>
              No playoff fixtures yet.
            </GlassCard>
          )}
        </>
      )}
    </div>
  )
}