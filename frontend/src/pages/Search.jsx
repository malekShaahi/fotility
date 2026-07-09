import { useMemo, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import { matches, leagues } from '@/data/mockData'
import MatchCard from '@/components/ui/MatchCard'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Search() {
  const [q, setQ] = useState('')

  const results = useMemo(() => {
    if (!q.trim()) return { matches: [], leagues: [] }
    const query = q.toLowerCase()
    const safeMatches = Array.isArray(matches) ? matches : []
    const safeLeagues = Array.isArray(leagues) ? leagues : []
    return {
      matches: safeMatches.filter(
        (m) =>
          (m?.home?.name ?? '').toLowerCase().includes(query) ||
          (m?.away?.name ?? '').toLowerCase().includes(query),
      ),
      leagues: safeLeagues.filter((l) => (l?.name ?? '').toLowerCase().includes(query)),
    }
  }, [q])

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-4">Search</h1>
      <div className="flex items-center gap-2 rounded-2xl glass px-4 py-3 mb-6">
        <FiSearch className="w-4 h-4 text-[var(--color-muted)]" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search teams, leagues, matches…"
          className="bg-transparent outline-none text-sm flex-1 placeholder:text-[var(--color-muted-dim)]"
        />
      </div>

      {q && results.matches.length === 0 && results.leagues.length === 0 && (
        <p className="text-sm text-[var(--color-muted)] text-center py-10">No results for "{q}"</p>
      )}

      {results.leagues.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2">Leagues</h2>
          <div className="flex flex-wrap gap-2">
            {results.leagues.map((l) => {
              const Icon = getLeagueIcon(l?.name)
              return (
                <span key={l?.id} className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full glass">
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: l?.color, display: 'block' }} />
                  {l?.name}
                </span>
              )
            })}
          </div>
        </div>
      )}

      {results.matches.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {results.matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  )
}
