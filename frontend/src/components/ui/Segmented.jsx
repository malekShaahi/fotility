import { m as motion } from 'framer-motion'

/**
 * iOS-style segmented control. One option is active at a time.
 * `layoutId` must be unique per screen so the sliding thumb animates in place.
 */
export default function Segmented({ items, value, onChange, layoutId = 'segmented-thumb', ariaLabel, className = '', scrollable = false, grid = false }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={`segmented min-w-0 max-w-full ${grid ? 'grid grid-cols-3 gap-0.5 !rounded-3xl' : 'flex'} ${scrollable ? 'overflow-x-auto scrollbar-none' : ''} ${className}`}>
      {items.map((item) => {
        const active = item.key === value
        const Icon = item.icon
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={`relative min-h-10 rounded-full font-semibold transition-colors ${scrollable ? 'min-w-[5.5rem] flex-1 whitespace-nowrap px-4' : (grid ? 'min-w-0 px-1' : 'min-w-0 flex-1 px-1.5 sm:px-3')}`}
            style={{ color: active ? 'var(--color-white)' : 'var(--color-muted)' }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="segmented-thumb absolute inset-0"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className={`relative z-10 inline-flex max-w-full items-center justify-center gap-1.5 leading-tight ${scrollable ? 'text-sm' : 'text-[13px] sm:text-sm'}`}>
              {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span className={scrollable ? '' : 'truncate'}>{item.label}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
