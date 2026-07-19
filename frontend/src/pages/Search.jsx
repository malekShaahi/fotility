import { useCallback, useEffect, useRef, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Search() {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const timerRef = useRef(null)
  const requestRef = useRef(0)

  const search = useCallback((query) => {
    const requestId = ++requestRef.current
    if (!query.trim()) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    api
      .searchLeagues(query.trim())
      .then((res) => {
        const data = res?.leagueData ?? res?.data ?? res ?? []
        if (requestId === requestRef.current) setResults(Array.isArray(data) ? data : [])
      })
      .catch(() => { if (requestId === requestRef.current) setResults([]) })
      .finally(() => { if (requestId === requestRef.current) setLoading(false) })
  }, [])

  useEffect(() => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => search(q), 300)
    return () => clearTimeout(timerRef.current)
  }, [q, search])

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-4">Search</h1>
      <div className="flex items-center gap-2 rounded-2xl glass px-4 py-3 mb-6">
        <FiSearch className="w-4 h-4 text-[var(--color-muted)]" />
        <input
          type="search"
          aria-label="Search leagues"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search leagues…"
          className="bg-transparent outline-none text-sm flex-1 placeholder:text-[var(--color-muted-dim)]"
        />
      </div>

      {q && !loading && results.length === 0 && (
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <FiSearch className="w-5 h-5 text-[var(--color-muted)]" />
          </div>
          <p className="text-sm text-[var(--color-muted)]">No results for "{q}"</p>
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-[var(--color-surface-2)] animate-pulse" />
          ))}
        </div>
      )}

      {results.length > 0 && !loading && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-3">Leagues</h2>
          <div className="space-y-2">
            {results.map((l) => {
              const Icon = getLeagueIcon(l?.name)
              return (
                <button
                  key={l?.id}
                  onClick={() => navigate(`/leagues/${l?.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl glass hover:border-white/10 transition-colors text-left"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(18,226,154,0.1)', border: '1px solid rgba(18,226,154,0.2)' }}
                  >
                    <Icon className="w-4 h-4" style={{ color: 'var(--color-emerald)', display: 'block' }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{l?.name}</div>
                    <div className="text-[11px] text-[var(--color-muted)]">{l?.ccode ?? ''}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}