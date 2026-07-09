import { useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'

/**
 * Glass surface with mouse-tracked ambient glow and a gentle 3D tilt.
 * Set `tilt={false}` for dense list items where the effect would be noisy.
 */
export default function GlassCard({
  children,
  className = '',
  tilt = true,
  strong = false,
  as: Component = motion.div,
  whileHover,
  whileTap,
  ...props
}) {
  const ref = useRef(null)
  const x = useMotionValue(0.5)
  const y = useMotionValue(0.5)
  const rotateX = useSpring(useTransform(y, [0, 1], [tilt ? 4 : 0, tilt ? -4 : 0]), { stiffness: 200, damping: 20 })
  const rotateY = useSpring(useTransform(x, [0, 1], [tilt ? -4 : 0, tilt ? 4 : 0]), { stiffness: 200, damping: 20 })
  const glowX = useTransform(x, [0, 1], ['0%', '100%'])
  const glowY = useTransform(y, [0, 1], ['0%', '100%'])

  function handleMove(e) {
    if (!tilt || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    x.set((e.clientX - rect.left) / rect.width)
    y.set((e.clientY - rect.top) / rect.height)
  }
  function handleLeave() {
    x.set(0.5)
    y.set(0.5)
  }

  return (
    <Component
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      whileHover={whileHover ?? { scale: tilt ? 1.015 : 1.02, transition: { duration: 0.2, ease: 'easeOut' } }}
      whileTap={whileTap ?? { scale: 0.97 }}
      className={`relative rounded-3xl ${strong ? 'glass-strong' : 'glass'} overflow-hidden ${className}`}
      {...props}
    >
      {tilt && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300"
          style={{
            background: useTransform(
              [glowX, glowY],
              ([gx, gy]) => `radial-gradient(220px circle at ${gx} ${gy}, rgba(18,226,154,0.10), transparent 70%)`,
            ),
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </Component>
  )
}
