import { memo } from 'react'
import { motion } from 'framer-motion'
import FactCard from './FactCard'
import FactsFeedItem from './FactsFeedItem'
import GlassCard from '@/components/ui/GlassCard'
import { useLanguage } from '@/context/LanguageContext'

/**
 * Live Match card for the Stats tab.
 * Renders live-related information (status, added time, VAR, last event,
 * live stats like possession/dangerous attack, and the chronological
 * event feed). Only shown when the match is live and data exists.
 *
 * Reuses FactCard for individual items (gets pulse animation on value
 * change) and FactsFeedItem for the event feed (memoized per-row).
 */
function LiveMatchCard({ facts, eventFeed, statusShort, isLive }) {
  const { t } = useLanguage()
  const liveFacts = facts || []
  const feed = eventFeed || []

  // Don't render if not live or no live data at all
  if (!isLive && liveFacts.length === 0) return null

  // When match is live, always show the card (at minimum with status)
  const hasContent = liveFacts.length > 0 || feed.length > 0
  if (!isLive && !hasContent) return null

  // Build a status fact from the statusShort. The status value (e.g. "LIVE",
  // "HT", "45'") is rendered as-is; only the label "Match Status" is translated.
  const statusFact = isLive && statusShort
    ? { id: 'live-status', kind: 'lastEvent', title: t('match.matchStatus'), value: statusShort }
    : null

  const allFacts = statusFact ? [statusFact, ...liveFacts] : liveFacts

  return (
    <GlassCard tilt={false} className="p-5">
      <div className="flex items-center gap-2 mb-3">
        <motion.span
          animate={{ opacity: isLive ? [1, 0.4, 1] : 1 }}
          transition={{ duration: 2, repeat: isLive ? Infinity : 0, ease: 'easeInOut' }}
          className="w-2 h-2 rounded-full"
          style={{ background: isLive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
        />
        <h3 className="text-sm font-semibold">{t('match.liveMatch')}</h3>
      </div>

      {/* Live fact items (added time, VAR, last event, live stats) */}
      {allFacts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-4">
          {allFacts.map((f) => (
            <FactCard key={f.id} fact={f} />
          ))}
        </div>
      )}

      {/* Chronological live event feed */}
      {feed.length > 0 && (
        <>
          <div className="border-t border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] pt-3 mb-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)] mb-2 px-0.5">
              {t('match.liveEvents')}
            </h4>
          </div>
          <div>
            {feed.map((item) => (
              <FactsFeedItem key={item.id} item={item} />
            ))}
          </div>
        </>
      )}
    </GlassCard>
  )
}

function propsAreEqual(prev, next) {
  return (
    prev.isLive === next.isLive &&
    prev.statusShort === next.statusShort &&
    prev.facts === next.facts &&
    prev.eventFeed === next.eventFeed
  )
}

export default memo(LiveMatchCard, propsAreEqual)
