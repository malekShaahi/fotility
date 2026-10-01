/** A row of 3–5 key numbers (age, height, value…) under a page header. */
export default function FactStrip({ items }) {
  const shown = items.filter((item) => item.value !== '' && item.value != null && item.value !== '—')
  if (shown.length === 0) return null
  return (
    <dl className="flex divide-x divide-[color-mix(in_srgb,var(--color-white)_10%,transparent)] border-t border-[color-mix(in_srgb,var(--color-white)_10%,transparent)] rtl:divide-x-reverse">
      {shown.map((item) => (
        <div key={item.label} className="min-w-0 flex-1 px-1 py-3 text-center">
          <dd className="truncate whitespace-nowrap font-display text-[0.875rem] font-bold leading-tight sm:text-lg">{item.value}</dd>
          <dt className="mt-0.5 text-xs leading-tight text-[var(--color-muted)]">{item.label}</dt>
        </div>
      ))}
    </dl>
  )
}
