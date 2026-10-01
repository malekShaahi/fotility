/**
 * A content section: heading OUTSIDE the card (like iOS), body on an opaque
 * grouped surface. Replaces the old "small uppercase title inside a glass card".
 * `flush` removes body padding for edge-to-edge lists.
 */
export default function Section({ title, action, children, flush = false, className = '', bodyClassName = '' }) {
  return (
    <section className={className}>
      {(title || action) && (
        <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
          {title && <h2 className="flex items-center gap-1 font-display text-lg font-semibold tracking-tight">{title}</h2>}
          {action && <div className="shrink-0 text-sm text-[var(--color-muted)]">{action}</div>}
        </div>
      )}
      <div className={`list-group ${flush ? '' : 'p-4 sm:p-5'} ${bodyClassName}`}>{children}</div>
    </section>
  )
}
