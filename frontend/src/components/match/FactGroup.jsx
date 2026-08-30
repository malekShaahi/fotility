import FactCard from './FactCard'
import { useLanguage } from '@/context/LanguageContext'
import { groupNameKey } from '@/utils/localizedTitles'

/** A titled group of fact cards. Renders nothing if there are no items —
 *  callers only pass groups that already contain data.
 *
 *  The group `name` (an English string from matchDetailMapper) is translated
 *  via `t(groupNameKey(name))` when a known group name is available; otherwise
 *  the original name is shown. */
export default function FactGroup({ name, items }) {
  const { t } = useLanguage()
  if (!items?.length) return null

  const key = groupNameKey(name)
  const label = (key && t(key)) || name

  return (
    <div className="mb-5 last:mb-0">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2.5 px-0.5">
        {label}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {items.map((f) => (
          <FactCard key={f.id} fact={f} />
        ))}
      </div>
    </div>
  )
}
