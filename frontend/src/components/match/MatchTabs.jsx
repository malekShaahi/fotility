import { useLanguage } from '@/context/LanguageContext'
import Segmented from '@/components/ui/Segmented'
import StickyTabs from '@/components/ui/StickyTabs'

const TAB_KEYS = [
  ['Overview', 'match.tabOverview'],
  ['Stats', 'match.tabStats'],
  ['Lineups', 'match.tabLineups'],
  ['Timeline', 'match.tabTimeline'],
  ['Facts', 'match.tabFacts'],
  ['H2H', 'match.tabH2H'],
]

/**
 * Six pages is too many for one row on a phone (labels got cut and the bar
 * scrolled sideways, hiding pages). On phones all six sit in a 3 x 2 grid so
 * every page is visible at once; from 640px up they share one sticky row.
 */
export default function MatchTabs({ active, onChange }) {
  const { t } = useLanguage()
  const items = TAB_KEYS.map(([key, labelKey]) => ({ key, label: t(labelKey) }))
  const label = t('pages.matches')
  return (
    <div className="mb-5">
      <div className="sm:hidden">
        <Segmented grid items={items} value={active} onChange={onChange} layoutId="match-tab-active-grid" ariaLabel={label} />
      </div>
      <div className="hidden sm:block">
        <StickyTabs items={items} value={active} onChange={onChange} layoutId="match-tab-active" ariaLabel={label} />
      </div>
    </div>
  )
}
