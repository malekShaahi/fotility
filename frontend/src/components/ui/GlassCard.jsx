import { useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'

/** A decorative card with an optional, pointer-only tilt. Clickable cards remain keyboard reachable. */
export default function GlassCard({
  children,
  className = '',
  tilt = true,
  strong = false,
  as: Component = motion.div,
  whileHover,
  whileTap,
  onClick,
  onKeyDown,
  style,
  ...props
}) {
  const ref = useRef(null)
  const reduceMotion = useReducedMotion()
  const enableTilt = tilt && !reduceMotion
  const x = useMotionValue(0.5)
  const y = useMotionValue(0.5)
  const rotateX = useSpring(useTransform(y, [0, 1], [enableTilt ? 3 : 0, enableTilt ? -3 : 0]), { stiffness: 220, damping: 24 })
  const rotateY = useSpring(useTransform(x, [0, 1], [enableTilt ? -3 : 0, enableTilt ? 3 : 0]), { stiffness: 220, damping: 24 })
  const glowX = useTransform(x, [0, 1], ['0%', '100%'])
  const glowY = useTransform(y, [0, 1], ['0%', '100%'])
  const glowBackground = useTransform(
    [glowX, glowY],
    ([gx, gy]) => `radial-gradient(220px circle at ${gx} ${gy}, rgba(18,226,154,0.10), transparent 70%)`,
  )
  const interactive = typeof onClick === 'function'

  function handleMove(event) {
    if (!enableTilt || event.pointerType === 'touch' || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    x.set(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)))
    y.set(Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)))
  }
  function handleLeave() { x.set(0.5); y.set(0.5) }
  function handleKeyDown(event) {
    if (interactive && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      onClick(event)
    }
    onKeyDown?.(event)
  }

  return (
    <Component
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      style={{ ...style, rotateX, rotateY, transformPerspective: 800 }}
      whileHover={whileHover ?? (reduceMotion ? undefined : { scale: enableTilt ? 1.012 : 1.01, transition: { duration: 0.18, ease: 'easeOut' } })}
      whileTap={whileTap ?? (reduceMotion ? undefined : { scale: 0.98 })}
      className={`relative group rounded-3xl ${strong ? 'glass-strong' : 'glass'} overflow-hidden ${interactive ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {enableTilt && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ background: glowBackground }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </Component>
  )
}
