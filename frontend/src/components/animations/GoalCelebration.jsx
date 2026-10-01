import { motion } from 'framer-motion'
import { SoccerBall } from '@/components/ui/icons'

const TEXT = 'GOOOOOOOOOOL!'
const LETTERS = TEXT.split('')
const STAGGER = 0.028 // seconds between each letter

/** Bounded particles that burst from center on impact */
const PARTICLES = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2
  const dist = 48 + Math.random() * 42
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 30,
    size: 2 + Math.random() * 4,
    delay: 0.4 + Math.random() * 0.1,
  }
})

/**
 * Broadcast-style goal celebration — bounded to GPU-only properties
 * (transform/opacity) with a small, fixed number of animated nodes so it
 * never hammers the main thread on low-end devices.
 *
 * Props:
 *   goal  — { side, teamName, scorerName, minute }
 *   color — CSS colour (team accent or theme fallback)
 */
export default function GoalCelebration({ goal, color }) {
  return (
    <motion.div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden rounded-[inherit]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      {/* ── Colour flash ── */}
      <motion.div
        className="absolute inset-0 rounded-[inherit]"
        style={{ background: color }}
        initial={{ opacity: 0.5 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />

      {/* ── Flat dark backdrop (no per-frame gradient paint) ── */}
      <motion.div
        className="absolute inset-0"
        style={{ background: 'rgba(6,7,10,0.93)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />

      {/* ── Shockwave rings (2) ── */}
      {[0.5, 0.62].map((delay, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: 60 - i * 10,
            height: 60 - i * 10,
            border: `2px solid ${color}`,
            top: '50%',
            left: '50%',
            marginTop: -(30 - i * 5),
            marginLeft: -(30 - i * 5),
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 7], opacity: [0, 0.22, 0] }}
          transition={{ duration: 1.0, delay, ease: 'easeOut' }}
        />
      ))}

      {/* ── Burst particles (6) ── */}
      {PARTICLES.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            background: color,
            top: '50%',
            left: '50%',
          }}
          initial={{ x: 0, y: 0, opacity: 0.85 }}
          animate={{ x: p.x, y: p.y, opacity: 0 }}
          transition={{ duration: 0.6, delay: p.delay, ease: 'easeOut' }}
        />
      ))}

      {/* ── Ball drop (no blur glow) ── */}
      <motion.span
        className="goal-celebration-icon relative z-10 block select-none"
        style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))', color }}
        initial={{ y: -80, scale: 0.4, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <SoccerBall className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.75} />
      </motion.span>

      {/* ── "GOOOOOOOOOOL!" — staggered letters (tween only) ── */}
      <div className="goal-celebration-title relative z-10 flex items-end justify-center mt-2" style={{ height: 38 }}>
        {LETTERS.map((ch, i) => {
          const isO = ch === 'O'
          return (
            <motion.span
              key={i}
              className="font-display font-black tracking-tight leading-none"
              style={{
                fontSize: isO ? 'clamp(1.05rem, 5vw, 1.6rem)' : 'clamp(1rem, 4.7vw, 1.5rem)',
                color: isO ? color : 'rgba(255,255,255,0.75)',
              }}
              initial={{ opacity: 0, scale: 0.3, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.5 + i * STAGGER, ease: 'easeOut' }}
            >
              {ch}
            </motion.span>
          )
        })}
      </div>

      {/* ── Team name (large) ── */}
      <motion.p
        className="relative z-10 text-lg font-bold text-[#ffffff] mt-2 tracking-wide"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.35, ease: 'easeOut' }}
      >
        {goal?.teamName}
      </motion.p>

      {/* ── Scorer · Minute ── */}
      {(goal?.scorerName || goal?.minute) && (
        <motion.p
          className="relative z-10 text-sm text-white/60 font-medium mt-0.5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.3, ease: 'easeOut' }}
        >
          {goal?.scorerName && <span>{goal.scorerName}</span>}
          {goal?.scorerName && goal?.minute && (
            <span className="mx-2 opacity-30">|</span>
          )}
          {goal?.minute && (
            <span className="font-mono tabular-nums">{goal.minute}</span>
          )}
        </motion.p>
      )}
    </motion.div>
  )
}
