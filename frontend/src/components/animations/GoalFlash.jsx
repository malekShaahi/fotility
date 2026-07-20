import { motion, AnimatePresence } from 'framer-motion'

/**
 * Celebratory overlay triggered for a moment whenever a team scores.
 * Purely decorative — sits absolutely inside a `relative overflow-hidden` parent.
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
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.4, 0] }}
            transition={{ duration: 1 }}
            style={{ background: `radial-gradient(circle, color-mix(in srgb, ${color} 33%, transparent), transparent 70%)` }}
          />
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute rounded-full border-2"
              style={{ borderColor: color }}
              initial={{ width: 16, height: 16, opacity: 0.85 }}
              animate={{ width: 280, height: 280, opacity: 0 }}
              transition={{ duration: 1.1, delay: i * 0.15, ease: 'easeOut' }}
            />
          ))}
          <motion.span
            className="relative font-display font-bold tracking-widest text-xs px-3 py-1 rounded-full shadow-lg"
            style={{ background: color, color: '#06070A' }}
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.3, 1] }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            GOAL
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
