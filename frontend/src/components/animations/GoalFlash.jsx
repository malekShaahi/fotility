import { motion, AnimatePresence } from 'framer-motion'

/**
 * Celebratory overlay triggered for a moment whenever a team scores.
 * Purely decorative — sits absolutely inside a `relative overflow-hidden` parent.
 * Uses only transform/opacity on a fixed number of nodes.
 */
export default function GoalFlash({ show, color = 'var(--color-emerald)' }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-[inherit]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.18, 0] }}
            transition={{ duration: 0.9 }}
            style={{ background: color }}
          />
          {[0, 1].map((i) => (
            <motion.div
              key={i}
              className="absolute rounded-full border-2"
              style={{ borderColor: color }}
              initial={{ width: 16, height: 16, opacity: 0.8 }}
              animate={{ width: 260, height: 260, opacity: 0 }}
              transition={{ duration: 1.0, delay: i * 0.15, ease: 'easeOut' }}
            />
          ))}
          <motion.span
            className="relative font-display font-bold tracking-widest text-xs px-3 py-1 rounded-full"
            style={{ background: color, color: '#06070A' }}
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.25, 1] }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            GOAL
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
