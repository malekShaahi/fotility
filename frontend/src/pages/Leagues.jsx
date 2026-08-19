import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { api } from '@/services/api'
import { mapLeague } from '@/services/mappers'
import GlassCard from '@/components/ui/GlassCard'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Leagues() {
  const navigate = useNavigate()
  const [leagues, setLeagues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    api
      .getLeagues()
      .then((r) => {
        if (!alive) return
        setLeagues((r?.leagueData || []).map(mapLeague).filter(Boolean))
      })
      .catch((err) => {
        if (alive) { setLeagues([]); setError(err.message || 'Unable to load leagues.') }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [])

  const list = Array.isArray(leagues) ? leagues : []

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Leagues</h1>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-48 rounded-3xl bg-[var(--color-surface-2)] animate-pulse" />
          ))}
        </div>
      ) : list.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {list.map((l) => {
            const Icon = getLeagueIcon(l?.name)
            return (
              <GlassCard
                key={l?.id}
                onClick={() => navigate(`/leagues/${l?.id}`, { state: { league: l } })}
                whileTap={{ scale: 0.97 }}
                className="cursor-pointer group"
              >
                <div className="flex flex-col items-center justify-center px-5 py-8 text-center gap-5">
                  {/* Icon container — centered, with glow */}
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_24px_var(--color-primary-a15)]"
                    style={{
                      background: 'linear-gradient(145deg, var(--color-primary-a16), var(--color-primary-a4))',
                      border: '1px solid var(--color-primary-a22)',
                    }}
                  >
                    <Icon className="w-8 h-8" style={{ color: 'var(--color-emerald)' }} />
                  </div>

                  {/* Text — centered with proper hierarchy */}
                  <div className="w-full">
                    <div
                      className="text-[15px] font-semibold leading-snug transition-colors duration-200 group-hover:text-[var(--color-emerald)]"
                    >
                      {l?.name}
                    </div>
                    <div className="text-[11px] text-[var(--color-muted-dim)] mt-1 tracking-wide">
                      {l?.country}
                    </div>
                  </div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      ) : (
        <GlassCard className="p-10 text-center">
          {error && <p className="mb-3 text-sm text-red-300">{error}</p>}
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <Trophy className="w-6 h-6 text-[var(--color-muted)]" />
          </div>
          <p className="text-sm text-[var(--color-muted)]">No leagues available.</p>
        </GlassCard>
      )}
    </div>
  )
}