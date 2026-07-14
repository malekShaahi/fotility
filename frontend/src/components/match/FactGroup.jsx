import FactCard from './FactCard'

/** A titled group of fact cards. Renders nothing if there are no items —
 *  callers only pass groups that already contain data. */
export default function FactGroup({ name, items }) {
  if (!items?.length) return null

  return (
    <div className="mb-5 last:mb-0">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2.5 px-0.5">
        {name}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {items.map((f) => (
          <FactCard key={f.id} fact={f} />
        ))}
      </div>
    </div>
  )
}
