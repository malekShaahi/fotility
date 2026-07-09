import { useEffect, useState } from 'react'
import { useParams, useLocation, Link } from 'react-router-dom'
import { FiChevronLeft } from 'react-icons/fi'
import { api } from '@/services/api'
import { mapMatch, mapLeagueTable, mapLeague } from '@/services/mappers'
import { sortMatchesByPriority } from '@/utils/dateGroups'
import GlassCard from '@/components/ui/GlassCard'
import MatchCard from '@/components/ui/MatchCard'
import StandingsTable from '@/components/sections/StandingsTable'
import PlayoffBracket from '@/components/league/PlayoffBracket'

// Knockout-stage round codes in bracket order. Group-stage matches use plain
// numeric round codes ("1", "2", "3"...) and are excluded from the bracket.
const KNOCKOUT_ORDER = ['1/16', '1/8', '1/4', '1/2', 'bronze', 'final']

export default function LeagueDetails() {
  const { id } = useParams()
  const location = useLocation()
  const [data, setData] = useState(null)
  const [leagueMeta, setLeagueMeta] = useState(location.state?.league || null)
  const [tab, setTab] = useState('matches')

  useEffect(() => {
    let alive = true
    setData(null)
    api
      .getLeagueDetail(id)
      .then((r) => {
        if (!alive) return
        setData(r?.resualt ?? null)
      })
      .catch(() => {
        if (alive) setData(null)
      })

    if (!location.state?.league) {
      api.getLeagues().then((r) => {
        if (!alive) return
        const found = (r?.leagueData || []).map(mapLeague).find((l) => String(l.id) === String(id))
        if (found) setLeagueMeta(found)
      })
    }
    return () => {
      alive = false
    }
  }, [id])

  if (!data) return <div className="py-20 text-center">Loading...</div>

  const rawMatches = data?.matchData ?? []
  const matches = rawMatches.map(mapMatch)
  const tables = mapLeagueTable(data?.tableData)
  const season = data?.tableData?.season

  const playoffs = KNOCKOUT_ORDER
    .map((code) => {
      const idxs = []
      rawMatches.forEach((raw, i) => {
        if (raw?.round === code) idxs.push(i)
      })
      if (!idxs.length) return null
      return {
        code,
        stage: rawMatches[idxs[0]]?.roundName || code,
        matches: idxs.map((i) => matches[i]),
      }
    })
    .filter(Boolean)

  return (
    <div>
      <Link to="/leagues" className="inline-flex items-center gap-1 mb-5 text-sm text-[var(--color-muted)] hover:text-[var(--color-white)]">
        <FiChevronLeft /> Back
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold">{leagueMeta?.name || `League #${id}`}</h1>
        <p className="text-sm opacity-70">
          {leagueMeta?.country ? `${leagueMeta.country} · ` : ''}
          {season ? `Season ${season}` : ''}
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        {['matches', 'table', 'playoffs'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2 rounded-xl capitalize text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: tab === t ? 'rgba(18,226,154,0.14)' : 'rgba(255,255,255,0.06)',
              color: tab === t ? 'var(--color-emerald)' : 'var(--color-muted)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'matches' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {matches.length ? (
            sortMatchesByPriority(matches).map((m) => <MatchCard key={m.id} match={m} />)
          ) : (
            <GlassCard className="p-4">No matches</GlassCard>
          )}
        </div>
      )}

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
            <GlassCard className="p-4">No table available</GlassCard>
          )}
        </div>
      )}

      {tab === 'playoffs' && <PlayoffBracket playoffs={playoffs} />}
    </div>
  )
}
