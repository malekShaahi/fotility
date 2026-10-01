import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

/** iOS system tints for the little rounded icon squares. */
export const TINTS = {
  green: '#34c759',
  blue: '#0a84ff',
  purple: '#af52de',
  orange: '#ff9500',
  red: '#ff3b30',
  gray: '#8e8e93',
  teal: '#30b0c7',
}

/**
 * A titled, rounded group of rows — the building block of every settings-style
 * screen. Rows are separated by inset hairlines (see .list-row in index.css).
 */
export function ListGroup({ title, footer, children, className = '' }) {
  return (
    <section className={className}>
      {title && <h2 className="list-header">{title}</h2>}
      <div className="list-group">{children}</div>
      {footer && <p className="list-footer">{footer}</p>}
    </section>
  )
}

/**
 * One row. Renders a <Link> when `to` is given, a <button> when `onClick` is
 * given, otherwise a plain <div> (read-only info row).
 */
export function ListRow({
  icon: Icon, tint = 'gray', label, description, value, badge,
  to, onClick, danger = false, chevron, trailing, leading, className = '', disabled = false,
}) {
  const interactive = Boolean(to || onClick)
  const showChevron = chevron ?? interactive
  const content = (
    <>
      {leading}
      {Icon && (
        <span className="list-icon" style={{ background: danger ? TINTS.red : TINTS[tint] || tint }} aria-hidden="true">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      )}
      <span className="min-w-0 flex-1 py-1.5">
        <span className={`block truncate text-[0.9375rem] font-medium ${danger ? 'text-[var(--color-red)]' : ''}`}>{label}</span>
        {description && <span className="block truncate text-[0.8125rem] text-[var(--color-muted)]">{description}</span>}
      </span>
      {badge && (
        <span className="shrink-0 rounded-full bg-[var(--color-amber)]/15 px-2 py-0.5 text-xs font-semibold text-[var(--color-amber)]">{badge}</span>
      )}
      {value != null && value !== '' && (
        <span className="max-w-[45%] shrink-0 truncate text-[0.9375rem] text-[var(--color-muted)]">{value}</span>
      )}
      {trailing}
      {showChevron && <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-muted-dim)] rtl:-scale-x-100" aria-hidden="true" />}
    </>
  )
  const cls = `list-row ${Icon || leading ? '' : 'no-icon'} ${className}`
  if (to) return <Link to={to} className={cls}>{content}</Link>
  if (onClick) return <button type="button" onClick={onClick} disabled={disabled} className={`${cls} disabled:opacity-60`}>{content}</button>
  return <div className={cls}>{content}</div>
}
