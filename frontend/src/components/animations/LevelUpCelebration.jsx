import { motion } from 'framer-motion'
import { Trophy } from 'lucide-react'

const TITLE_TEXT = 'LEVEL UP!'
const LETTERS = TITLE_TEXT.split('')
const STAGGER = 0.03

/** Bounded particles that burst from center on level-up. */
const PARTICLES = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2
  const dist = 56 + Math.random() * 48
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 28,
    size: 3 + Math.random() * 5,
    delay: 0.35 + Math.random() * 0.12,
  }
})

/**
 * Full-screen level-up celebration overlay.
 *
 * Mirrors the existing GoalCelebration pattern — bounded to GPU-only
 * properties (transform/opacity) with a fixed number of animated nodes.
 *
 * Props:
 *   event — { level, xp, key }  (key forces remount on consecutive level-ups)
 *   onDismiss — called after auto-dismiss or tap
 */
export default function LevelUpCelebration({ event, onDismiss }) {
  if (!event) return null

  const { level, xp } = event

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onDismiss}
      role="alert"
      aria-label={`Level up! You reached level ${level}`}
    >
      {/* Colour flash */}
      <motion.div
        className="absolute inset-0"
        style={{ background: 'var(--color-emerald, #12e29a)' }}
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />

      {/* Dark backdrop */}
      <motion.div
        className="absolute inset-0"
        style={{ background: 'rgba(6,7,10,0.92)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />

      {/* Shockwave rings (2) */}
      {[0.45, 0.58].map((delay, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: 70 - i * 14,
            height: 70 - i * 14,
            border: '2px solid var(--color-emerald, #12e29a)',
            top: '42%',
            left: '50%',
            marginTop: -((70 - i * 14) / 2),
            marginLeft: -((70 - i * 14) / 2),
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 8], opacity: [0, 0.2, 0] }}
          transition={{ duration: 1.1, delay, ease: 'easeOut' }}
        />
      ))}

      {/* Burst particles */}
      {PARTICLES.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            background: i % 2 === 0 ? 'var(--color-emerald, #12e29a)' : 'var(--color-electric, #3e7bfa)',
            top: '42%',
            left: '50%',
          }}
          initial={{ x: 0, y: 0, opacity: 0.9 }}
          animate={{ x: p.x, y: p.y, opacity: 0 }}
          transition={{ duration: 0.7, delay: p.delay, ease: 'easeOut' }}
        />
      ))}

      {/* Trophy icon */}
      <motion.div
        className="level-up-icon relative z-10"
        style={{
          filter: 'drop-shadow(0 0 24px var(--color-primary-a50)) drop-shadow(0 4px 12px rgba(0,0,0,0.5))',
          color: 'var(--color-emerald, #12e29a)',
        }}
        initial={{ y: -90, scale: 0.3, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Trophy className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />
      </motion.div>

      {/* "LEVEL UP!" — staggered letters */}
      <div className="level-up-title relative z-10 flex items-end justify-center mt-3" style={{ height: 42 }}>
        {LETTERS.map((ch, i) => {
          const isSpecial = ch === '!' || ch === 'U' || ch === 'P'
          return (
            <motion.span
              key={`${event.key}-${i}`}
              className="font-display font-black tracking-tight leading-none"
              style={{
                fontSize: 'clamp(1.3rem, 6vw, 2rem)',
                color: isSpecial ? 'var(--color-emerald, #12e29a)' : 'rgba(255,255,255,0.85)',
                textShadow: isSpecial
                  ? '0 0 16px var(--color-emerald, #12e29a), 0 0 32px var(--color-primary-a30)'
                  : 'none',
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

      {/* New level number */}
      <motion.div
        className="relative z-10 mt-2 flex items-baseline gap-2"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.05, duration: 0.35, ease: 'easeOut' }}
      >
        <span className="font-display text-5xl sm:text-6xl font-black text-white">
          {level}
        </span>
        <span className="text-sm font-semibold uppercase tracking-wider text-[var(--color-muted)]">
          Level
        </span>
      </motion.div>

      {/* XP info */}
      {xp != null && (
        <motion.p
          className="relative z-10 mt-2 font-mono text-sm text-[var(--color-emerald, #12e29a)]"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.25, duration: 0.3, ease: 'easeOut' }}
        >
          {Number(xp).toLocaleString()} XP
        </motion.p>
      )}

      {/* Tap to dismiss hint */}
      <motion.p
        className="absolute bottom-8 z-10 text-[11px] text-white/30 font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.0, duration: 0.4 }}
      >
        Tap to dismiss
      </motion.p>
    </motion.div>
  )
}
