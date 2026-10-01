import { memo, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { usePrevious } from '@/hooks/usePrevious'
import { getFactIcon } from '@/utils/factIcons'
import { useLanguage } from '@/context/LanguageContext'
import { factTitleKey } from '@/utils/localizedTitles'

/**
 * A single compact fact card: icon, title, value, optional description.
 * When `fact.value` changes (live polling), the card briefly highlights
 * and scales up to draw attention — without re-rendering neighboring cards.
 *
 * The title is translated via `t(factTitleKey(fact))` when a known kind is
 * available; otherwise the original backend title is shown.
 */
function FactCard({ fact }) {
  const { t } = useLanguage()
  const prevValue = usePrevious(fact.value)
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    if (prevValue !== undefined && prevValue !== fact.value) {
      setPulse(true)
      const t = setTimeout(() => setPulse(false), 450)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fact.value])

  const { icon: Icon, color } = getFactIcon(fact.kind)
  const titleKey = factTitleKey(fact)
  const title = (titleKey && t(titleKey)) || fact.title

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: pulse ? 1.03 : 1,
      }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-2xl p-3.5 flex items-start gap-3"
      style={{ background: 'color-mix(in srgb, var(--color-white) 2%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: `color-mix(in srgb, ${color} 10%, transparent)` }}
        initial={false}
        animate={{ opacity: pulse ? 1 : 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />
      <span
        className="relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `color-mix(in srgb, ${color} 10%, transparent)` }}
      >
        <Icon className="w-4 h-4" style={{ color }} />
      </span>
      <div className="relative min-w-0 flex-1">
        <p className="text-xs text-[var(--color-muted)] leading-tight truncate">{title}</p>
        <p
          className="text-sm font-semibold leading-snug truncate transition-colors duration-300"
          style={{ color: pulse ? color : 'var(--color-white)' }}
        >
          {fact.value}
        </p>
        {fact.description && (
          <p className="text-xs text-[var(--color-muted-dim)] mt-0.5 truncate">{fact.description}</p>
        )}
      </div>
    </motion.div>
  )
}

function propsAreEqual(prev, next) {
  return (
    prev.fact.id === next.fact.id &&
    prev.fact.value === next.fact.value &&
    prev.fact.title === next.fact.title &&
    prev.fact.description === next.fact.description
  )
}

export default memo(FactCard, propsAreEqual)
