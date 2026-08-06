import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/**
 * A decorative material card.
 *
 * `tilt` enables a cheap CSS-only hover lift + static glow (GPU transform,
 * no pointer-tracking or per-pointermove layout work). Clickable cards stay
 * keyboard reachable and honor the framer `whileTap` scale.
 */
export default function GlassCard({
  children,
  className = '',
  tilt = false,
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
  const interactive = typeof onClick === 'function'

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
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      style={style}
      whileHover={whileHover}
      whileTap={whileTap ?? (reduceMotion ? undefined : { scale: 0.98 })}
      className={`relative group rounded-3xl ${strong ? 'glass-strong' : 'glass'} overflow-hidden ${interactive ? 'cursor-pointer' : ''} ${tilt ? 'glass-tilt' : ''} ${className}`}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </Component>
  )
}
