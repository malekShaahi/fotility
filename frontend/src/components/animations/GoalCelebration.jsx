import { motion } from 'framer-motion'

const TEXT = 'GOOOOOOOOOOL!'
const LETTERS = TEXT.split('')
const STAGGER = 0.035 // seconds between each letter

/** Particles that burst from center on impact */
const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2
  const dist = 55 + Math.random() * 60
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 30,
    size: 2 + Math.random() * 5,
    delay: 0.4 + Math.random() * 0.15,
    rotation: Math.random() * 360,
  }
})

/**
 * Broadcast-style goal celebration — Premier League energy.
 *
 * Choreography (~3.5 s total):
 *   0.00 s   Screen colour flash
 *   0.00 s   Dark backdrop fades in
 *   0.15 s   ⚽ drops from above with gravity bounce
 *   0.50 s   Shockwave rings expand
 *   0.45 s   Particles burst
 *   0.50 s   "G O O O O O O O O L !" — each letter springs in sequentially
 *   1.05 s   Team name (large) slides up
 *   1.25 s   Scorer · Minute fades in
 *   3.00 s   Everything fades out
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
        initial={{ opacity: 0.55 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />

      {/* ── Dark radial backdrop ── */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 40%, color-mix(in srgb, ${color} 9%, transparent), transparent 70%), rgba(6,7,10,0.93)`,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />

      {/* ── Shockwave rings ── */}
      {[0.5, 0.6, 0.72].map((delay, i) => (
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
          transition={{ duration: 1.1 - i * 0.1, delay, ease: 'easeOut' }}
        />
      ))}

      {/* ── Burst particles ── */}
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
          initial={{ x: 0, y: 0, opacity: 0.85, scale: 1, rotate: 0 }}
          animate={{
            x: p.x,
            y: p.y,
            opacity: 0,
            scale: 0,
            rotate: p.rotation + 90,
          }}
          transition={{ duration: 0.7, delay: p.delay, ease: 'easeOut' }}
        />
      ))}

      {/* ── Ball drop with gravity bounce ── */}
      <motion.div
        className="goal-celebration-ball relative z-10 select-none"
        initial={{ y: -120, scale: 0.35, opacity: 0 }}
        animate={[
          { y: 0, scale: 1, opacity: 1, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
          { y: -14, scale: 1.06, transition: { duration: 0.12, delay: 0.45, ease: 'easeOut' } },
          { y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 12, delay: 0.08 } },
        ]}
      >
        {/* Glow behind ball */}
        <motion.div
          className="absolute inset-0 rounded-full blur-2xl"
          style={{ background: color, transform: 'scale(1.6)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.3, 0.15] }}
          transition={{ duration: 0.9, delay: 0.35 }}
        />
        {/* Shadow */}
        <motion.div
          className="absolute rounded-full"
          style={{
            width: 48, height: 8, background: 'rgba(0,0,0,0.35)',
            filter: 'blur(5px)', bottom: -20, left: '50%', marginLeft: -24,
          }}
          initial={{ scaleX: 0.4, opacity: 0 }}
          animate={[
            { scaleX: 1.2, opacity: 0.5, transition: { duration: 0.45, ease: 'easeOut' } },
            { scaleX: 0.85, opacity: 0.25, transition: { duration: 0.25, delay: 0.45 } },
          ]}
        />
        {/* Ball */}
        <motion.span
          className="goal-celebration-icon relative block text-7xl lg:text-8xl leading-none"
          style={{ filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.5))' }}
          animate={{ rotate: [0, 18, -10, 6, 0] }}
          transition={{ duration: 0.7, delay: 0.45, ease: 'easeOut' }}
        >
          ⚽
        </motion.span>
      </motion.div>

      {/* ── "GOOOOOOOOOOL!" — staggered letters ── */}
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
                textShadow: isO ? `0 0 20px color-mix(in srgb, ${color} 53%, transparent), 0 0 40px color-mix(in srgb, ${color} 27%, transparent)` : 'none',
                // Wave offset: every O lifts slightly
                y: isO ? -2 : 0,
              }}
              initial={{ opacity: 0, scale: 0.2, y: 28, rotate: -20, filter: 'blur(4px)' }}
              animate={{
                opacity: 1,
                scale: [0.2, 1.2, 1],
                y: isO ? -2 : 0,
                rotate: [-20, 4, 0],
                filter: 'blur(0px)',
              }}
              transition={{
                duration: 0.5,
                delay: 0.5 + i * STAGGER,
                type: 'spring',
                stiffness: 280,
                damping: 13,
                filter: { type: 'tween', duration: 0.25, ease: 'easeOut' },
              }}
            >
              {ch}
            </motion.span>
          )
        })}
      </div>

      {/* ── Team name (large) ── */}
      <motion.p
        className="relative z-10 text-lg font-bold text-white mt-2 tracking-wide"
        initial={{ opacity: 0, y: 14, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 1.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {goal?.teamName}
      </motion.p>

      {/* ── Scorer · Minute ── */}
      {(goal?.scorerName || goal?.minute) && (
        <motion.p
          className="relative z-10 text-sm text-white/60 font-medium mt-0.5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.25, duration: 0.4, ease: 'easeOut' }}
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