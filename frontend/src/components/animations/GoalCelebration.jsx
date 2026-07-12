import { motion } from 'framer-motion'

/**
 * Full-width celebration banner that overlays the Scoreboard.
 *
 * Animation choreography (FotMob-inspired):
 *   0.0 – 0.3 s   Backdrop fades in
 *   0.15 – 0.7 s  Content scales + slides up (easeOutExpo)
 *   0.3 – 0.9 s   "⚽ GOAL!" springs in with bounce
 *   0.45 – 0.85 s Team name fades up
 *   0.6 – 1.0 s   Scorer + minute fades up
 *   0.0 – 2.5 s   Glow orbs pulse (repeating)
 *   3.0 – 3.5 s   Everything fades out
 *
 * Props:
 *   goal  — { side, teamName, scorerName, minute } or null
 *   color — CSS color value (team accent or theme fallback)
 */
export default function GoalCelebration({ goal, color }) {
  return (
    <motion.div
      className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden rounded-[inherit]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: 0.3,
        ease: 'easeOut',
      }}
    >
      {/* ── Dark gradient backdrop ── */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(160deg, ${color}30 0%, rgba(6,7,10,0.88) 50%, ${color}18 100%)`,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      />

      {/* ── Ambient glow orbs ── */}
      <motion.div
        className="absolute -top-10 -left-10 w-56 h-56 rounded-full blur-3xl"
        style={{ background: color }}
        animate={{
          scale: [1, 1.4, 1],
          opacity: [0.08, 0.2, 0.08],
        }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-8 -right-8 w-44 h-44 rounded-full blur-3xl"
        style={{ background: color }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.06, 0.16, 0.06],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 0.5,
        }}
      />

      {/* ── Content ── */}
      <motion.div
        className="relative z-10 flex flex-col items-center text-center px-6"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{
          duration: 0.55,
          ease: [0.16, 1, 0.3, 1], // easeOutExpo
        }}
      >
        {/* ⚽ GOAL! */}
        <motion.div
          className="flex items-center gap-2.5 mb-3"
          initial={{ opacity: 0, scale: 0.5, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.15,
            type: 'spring',
            stiffness: 200,
            damping: 12,
          }}
        >
          <motion.span
            className="text-3xl"
            animate={{ rotate: [0, -12, 8, -4, 0] }}
            transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
          >
            ⚽
          </motion.span>
          <span
            className="font-display text-3xl lg:text-4xl font-black tracking-tight"
            style={{ color }}
          >
            GOAL!
          </span>
        </motion.div>

        {/* Team name */}
        <motion.p
          className="text-lg font-semibold text-white mb-1"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          {goal?.teamName}
        </motion.p>

        {/* Scorer · Minute */}
        {(goal?.scorerName || goal?.minute) && (
          <motion.p
            className="text-sm text-white/70 font-medium"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.4 }}
          >
            {goal?.scorerName && <span>{goal.scorerName}</span>}
            {goal?.scorerName && goal?.minute && (
              <span className="mx-1.5 opacity-40">·</span>
            )}
            {goal?.minute && (
              <span className="font-mono tabular-nums">{goal.minute}</span>
            )}
          </motion.p>
        )}
      </motion.div>
    </motion.div>
  )
}