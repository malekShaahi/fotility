import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy, Search, X } from 'lucide-react'
import { api } from '@/services/api'
import { mapLeague } from '@/services/mappers'
import GlassCard from '@/components/ui/GlassCard'
import ErrorState from '@/components/ui/ErrorState'
import { useLanguage } from '@/context/LanguageContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { getLeagueIcon } from '@/utils/leagueIcons'

export default function Leagues() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [filter, setFilter] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [leagues, setLeagues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true); setError('')
    api
      .getLeagues()
      .then((r) => {
        if (!alive) return
        setLeagues((r?.leagueData || []).map(mapLeague).filter(Boolean))
      })
      .catch((err) => {
        if (alive) { setLeagues([]); setError(friendlyMessage(err, t('pages.leaguesFailed'))) }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [reloadKey, t])

  const all = Array.isArray(leagues) ? leagues : []
  const needle = filter.trim().toLowerCase()
  const list = needle ? all.filter((l) => `${l?.name || ''} ${l?.country || ''}`.toLowerCase().includes(needle)) : all

  return (
    <div>
      <h1 className="large-title">{t('pages.leagues')}</h1>

      {all.length > 6 && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl glass px-4 py-1 focus-within:border-[var(--color-emerald)]/50">
          <Search className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label={t('pages.leaguesFilter')}
            placeholder={t('pages.leaguesFilter')}
            className="min-h-11 flex-1 bg-transparent outline-none placeholder:text-[var(--color-muted-dim)]"
          />
          {filter && (
            <button type="button" onClick={() => setFilter('')} aria-label={t('searchx.clear')} className="grid h-10 w-10 place-items-center rounded-full text-[var(--color-muted)] hover:bg-white/10">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-48 rounded-3xl bg-[var(--color-surface-2)] animate-pulse" />
          ))}
        </div>
      ) : error && !all.length ? (
        <ErrorState title={t('pages.leaguesFailed')} message={error} onRetry={() => setReloadKey((n) => n + 1)} />
      ) : list.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {list.map((l) => {
            const Icon = getLeagueIcon(l?.name)
            return (
              <GlassCard
                key={l?.id ?? l?.leagueId}
                onClick={() => l?.id != null && navigate(`/leagues/${l.id}`, { state: { league: l } })}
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
                    <div className="text-xs text-[var(--color-muted)] mt-1 tracking-wide">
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
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
            <Trophy className="w-6 h-6 text-[var(--color-muted)]" />
          </div>
          <p className="text-sm text-[var(--color-muted)]">{needle ? t('pages.leaguesNoMatch', { query: filter.trim() }) : t('pages.leaguesNone')}</p>
        </GlassCard>
      )}
    </div>
  )
}