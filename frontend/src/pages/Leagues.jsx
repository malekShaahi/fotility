import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { mapLeague } from '@/services/mappers'
import GlassCard from '@/components/ui/GlassCard'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Leagues() {
  const navigate = useNavigate()
  const [leagues, setLeagues] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    api
      .getLeagues()
      .then((r) => {
        if (!alive) return
        setLeagues((r?.leagueData || []).map(mapLeague).filter(Boolean))
      })
      .catch(() => {
        if (alive) setLeagues([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const list = Array.isArray(leagues) ? leagues : []

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-6">Leagues</h1>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 rounded-3xl bg-[var(--color-surface-2)] animate-pulse" />
          ))}
        </div>
      ) : list.length ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map((l) => {
            const Icon = getLeagueIcon(l?.name)
            return (
              <GlassCard
                key={l?.id}
                onClick={() => navigate(`/leagues/${l?.id}`, { state: { league: l } })}
                whileTap={{ scale: 0.97 }}
                className="p-5 cursor-pointer flex flex-col items-center justify-center gap-3 text-center"
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    background: 'rgba(18,226,154,0.13)',
                    border: '1px solid rgba(18,226,154,0.3)',
                  }}
                >
                  <Icon className="w-6 h-6" style={{ color: 'var(--color-emerald)' }} />
                </div>
                <div className="w-full">
                  <div className="text-sm font-semibold">{l?.name}</div>
                  <div className="text-[11px] text-[var(--color-muted)] mt-0.5">{l?.country}</div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      ) : (
        <GlassCard className="p-10 text-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <span className="text-2xl">🏟️</span>
          </div>
          <p className="text-sm text-[var(--color-muted)]">No leagues available.</p>
        </GlassCard>
      )}
    </div>
  )
}