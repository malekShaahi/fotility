import { useLanguage } from '@/context/LanguageContext'
import StickyTabs from '@/components/ui/StickyTabs'

const TAB_KEYS = [
  ['Overview', 'match.tabOverview'],
  ['Stats', 'match.tabStats'],
  ['Lineups', 'match.tabLineups'],
  ['Timeline', 'match.tabTimeline'],
  ['Facts', 'match.tabFacts'],
  ['H2H', 'match.tabH2H'],
]

export default function MatchTabs({ active, onChange }) {
  const { t } = useLanguage()
  const items = TAB_KEYS.map(([key, labelKey]) => ({ key, label: t(labelKey) }))
  return (
    <div className="mb-5">
      <StickyTabs items={items} value={active} onChange={onChange} layoutId="match-tab-active" ariaLabel={t('pages.matches')} scrollable />
    </div>
  )
}
