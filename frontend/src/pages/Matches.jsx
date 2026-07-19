import { useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiAlertCircle, FiCalendar } from 'react-icons/fi'
import MatchCard from '@/components/ui/MatchCard'
import GlassCard from '@/components/ui/GlassCard'
import DateNavigation from '@/components/matches/DateNavigation'
import useDateMatches from '@/hooks/useDateMatches'
import { toLocalISODate } from '@/utils/dateGroups'

function MatchSkeletons() {
  return (
    <div className="space-y-3" aria-label="Loading matches" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="skeleton h-28 rounded-3xl" />
      ))}
    </div>
  )
}

export default function Matches() {
  const today = useMemo(() => toLocalISODate(new Date()), [])
  const { selectedDate, selectDate, matches, isLoading, error, retry } = useDateMatches(today)

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight mb-3">Matches</h1>
      <DateNavigation selectedDate={selectedDate} onDateChange={selectDate} />

      {isLoading ? <MatchSkeletons /> : error ? (
        <GlassCard className="p-10 text-center">
          <FiAlertCircle className="mx-auto mb-3 text-2xl text-[var(--color-red)]" aria-hidden="true" />
          <p className="text-sm text-[var(--color-muted)]">We couldn’t load matches for this date.</p>
          <button type="button" onClick={retry} className="mt-3 text-sm font-semibold text-[var(--color-emerald)]">
            Try again
          </button>
        </GlassCard>
      ) : matches.length > 0 ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="grid grid-cols-1 gap-3 lg:grid-cols-2"
          >
            {matches.map((match) => <MatchCard key={match.id} match={match} />)}
          </motion.div>
        </AnimatePresence>
      ) : (
        <GlassCard className="p-10 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/4">
            <FiCalendar className="text-2xl text-[var(--color-muted)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--color-muted)]">No matches scheduled</p>
          <p className="mt-1 text-xs text-[var(--color-muted-dim)]">Try selecting a different date</p>
        </GlassCard>
      )}
    </div>
  )
}
