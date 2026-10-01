import { memo } from 'react'
import { motion } from 'framer-motion'
import { getFactIcon } from '@/utils/factIcons'

/** A single row in the live match-facts event feed. Memoized so that
 *  appending a new event doesn't re-render the rest of the feed. */
function FactsFeedItem({ item }) {
  const { icon: Icon, color } = getFactIcon(item.kind)

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex items-center gap-3 py-2 px-1 border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] last:border-0"
    >
      <span className="font-mono text-xs w-9 shrink-0 tabular-nums" style={{ color }}>
        {item.minute}
      </span>
      <span
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `color-mix(in srgb, ${color} 10%, transparent)` }}
      >
        <Icon className="w-3.5 h-3.5" style={{ color }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug truncate">{item.title}</p>
        <p className="text-xs text-[var(--color-muted)] leading-snug truncate">{item.value}</p>
      </div>
    </motion.div>
  )
}

function propsAreEqual(prev, next) {
  return (
    prev.item.id === next.item.id &&
    prev.item.value === next.item.value &&
    prev.item.title === next.item.title &&
    prev.item.minute === next.item.minute
  )
}

export default memo(FactsFeedItem, propsAreEqual)
