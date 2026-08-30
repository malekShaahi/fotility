import { motion } from 'framer-motion'
import { useLanguage } from '@/context/LanguageContext'

const TAB_KEYS = [
  ['Overview', 'match.tabOverview'],
  ['Stats', 'match.tabStats'],
  ['Lineups', 'match.tabLineups'],
  ['Timeline', 'match.tabTimeline'],
  ['Facts', 'match.tabFacts'],
  ['H2H', 'match.tabH2H'],
]

export default function MatchTabs({ active, onChange }) {
  const { t } = useLanguage()
  return (
    <div className="match-tabs flex gap-1 p-1 rounded-2xl glass mb-5 overflow-x-auto scrollbar-none sticky top-0 z-20">
      {TAB_KEYS.map(([tab, labelKey]) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className="match-tab-button relative flex-1 min-w-[72px] py-2.5 text-[13px] font-medium rounded-xl transition-colors"
          style={{ color: active === tab ? '#06070A' : 'var(--color-muted)' }}
        >
          {active === tab && (
            <motion.div
              layoutId="match-tab-active"
              className="absolute inset-0 rounded-xl"
              style={{ background: 'linear-gradient(90deg, var(--color-emerald), var(--color-cyan))' }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative z-10">{t(labelKey)}</span>
        </button>
      ))}
    </div>
  )
}