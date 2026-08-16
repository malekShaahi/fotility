/**
 * A decorative material card.
 *
 * `tilt` enables a cheap CSS-only hover lift + static glow (GPU transform,
 * no pointer-tracking or per-pointermove layout work). Press feedback comes
 * from the `.pressable` CSS class (scale on :active) so the card carries no
 * animation-library cost. whileHover/whileTap are accepted and ignored —
 * call sites kept passing them from the framer era.
 */
export default function GlassCard({
  children,
  className = '',
  tilt = false,
  strong = false,
  as: Component = 'div',
  whileHover: _whileHover,
  whileTap: _whileTap,
  onClick,
  onKeyDown,
  style,
  ...props
}) {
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
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      style={style}
      className={`relative group rounded-3xl ${strong ? 'glass-strong' : 'glass'} overflow-hidden ${interactive ? 'cursor-pointer pressable' : ''} ${tilt ? 'glass-tilt' : ''} ${className}`}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </Component>
  )
}
