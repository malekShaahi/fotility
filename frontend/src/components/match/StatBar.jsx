import { motion } from 'framer-motion'
import { safeStat, sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'
import { statTitleKey } from '@/utils/localizedTitles'

/**
 * Defensive StatBar.
 *
 * Never crashes — if `stat` is missing/invalid we render nothing.
 * All numeric values are sanitized before rendering.
 *
 * The stat title is translated via `t(statTitleKey(stat))` when a known
 * stat key is available; otherwise the original backend title is shown.
 */
export default function StatBar({ stat }) {
  const { t } = useLanguage()
  if (!stat || typeof stat !== 'object') return null

  const titleKey = statTitleKey(stat)
  const title = (titleKey && t(titleKey)) || stat?.title || '—'
  const format = stat?.format ?? null
  const home = sanitizeNumber(stat?.home, 0)
  const away = sanitizeNumber(stat?.away, 0)
  const total = Math.max(home + away, 1)
  const homePct = (home / total) * 100
  const homeWins = home >= away

  return (
    <div className="mb-4 last:mb-0">
      <div className="flex items-center justify-between mb-1.5 text-sm">
        <span
          className="font-mono font-semibold w-12 text-right lg:text-left"
          style={{ color: homeWins ? 'var(--color-emerald)' : 'var(--color-white)' }}
        >
          {safeStat(home, format)}
        </span>
        <span className="text-[var(--color-muted)] text-xs text-center px-2 min-w-0 truncate">{title}</span>
        <span
          className="font-mono font-semibold w-12 text-right"
          style={{ color: !homeWins ? 'var(--color-electric)' : 'var(--color-white)' }}
        >
          {safeStat(away, format)}
        </span>
      </div>
      <div className="flex h-1.5 rounded-full overflow-hidden bg-white/5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${homePct}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{ background: homeWins ? 'var(--color-emerald)' : 'var(--color-muted-dim)' }}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${100 - homePct}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{ background: !homeWins ? 'var(--color-electric)' : 'var(--color-muted-dim)' }}
        />
      </div>
    </div>
  )
}
