import Segmented from '@/components/ui/Segmented'

/** Segmented tabs on a glass bar that sticks under the mobile header. */
export default function StickyTabs({ items, value, onChange, layoutId, ariaLabel, scrollable = false }) {
  return (
    <div className="sticky-tabs sticky sticky-below-header z-20 -mx-4 px-4 py-2 nav-glass lg:mx-0 lg:px-0">
      <Segmented items={items} value={value} onChange={onChange} layoutId={layoutId} ariaLabel={ariaLabel} scrollable={scrollable} />
    </div>
  )
}
