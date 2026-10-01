import { motion } from 'framer-motion'

/**
 * iOS-style segmented control. One option is active at a time.
 * `layoutId` must be unique per screen so the sliding thumb animates in place.
 */
export default function Segmented({ items, value, onChange, layoutId = 'segmented-thumb', ariaLabel, className = '', scrollable = false }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={`segmented flex ${scrollable ? 'overflow-x-auto scrollbar-none' : ''} ${className}`}>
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
            className={`relative min-h-10 rounded-full px-3 text-sm font-semibold transition-colors ${scrollable ? 'min-w-[5.5rem] flex-1 whitespace-nowrap px-4' : 'flex-1'}`}
            style={{ color: active ? 'var(--color-white)' : 'var(--color-muted)' }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="segmented-thumb absolute inset-0"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
              {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
              {item.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
