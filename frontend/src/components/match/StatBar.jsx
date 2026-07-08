import { motion } from 'framer-motion'
import { formatStat } from '@/utils/formatters'

/**
 * Defensive StatBar.
 *
 * Never crashes — if `stat` is missing/invalid we render an empty row.
 * All property access is optional-chained with sensible numeric fallbacks.
 */
export default function StatBar({ stat }) {
  if (!stat || typeof stat !== 'object') return null

  const title = stat?.title ?? '—'
  const format = stat?.format ?? null
  const home = Number(stat?.home ?? 0)
  const away = Number(stat?.away ?? 0)
  const total = Math.max(home + away, 1)
  const homePct = (home / total) * 100
  const homeWins = home >= away

  return (
    <div className="mb-4 last:mb-0">
      <div className="flex items-center justify-between mb-1.5 text-sm">
        <span
          className="font-mono font-semibold w-12 text-left"
          style={{ color: homeWins ? 'var(--color-emerald)' : 'var(--color-white)' }}
        >
          {formatStat(home, format)}
        </span>
        <span className="text-[var(--color-muted)] text-xs">{title}</span>
        <span
          className="font-mono font-semibold w-12 text-right"
          style={{ color: !homeWins ? 'var(--color-electric)' : 'var(--color-white)' }}
        >
          {formatStat(away, format)}
        </span>
      </div>
      <div className="flex h-1.5 rounded-full overflow-hidden bg-white/5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${homePct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ background: homeWins ? 'var(--color-emerald)' : 'var(--color-muted-dim)' }}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${100 - homePct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ background: !homeWins ? 'var(--color-electric)' : 'var(--color-muted-dim)' }}
        />
      </div>
    </div>
  )
}
