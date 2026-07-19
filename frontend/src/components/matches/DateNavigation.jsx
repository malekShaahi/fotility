import { AnimatePresence, motion } from 'framer-motion'
import { FiCalendar, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { toLocalISODate } from '@/utils/dateGroups'

function shiftDate(iso, offset) {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + offset)
  return toLocalISODate(date)
}

function dateLabel(iso) {
  const date = new Date(`${iso}T00:00:00`)
  const today = toLocalISODate(new Date())
  const formatted = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  if (iso === today) return `Today · ${formatted}`
  return formatted
}

export default function DateNavigation({ selectedDate, onDateChange }) {
  const today = toLocalISODate(new Date())
  const isToday = selectedDate === today
  const controlClass = 'h-11 w-11 shrink-0 rounded-xl grid place-items-center transition-colors hover:bg-white/8 active:scale-95'

  return (
    <div className="sticky top-0 z-20 -mx-1 mb-6 px-1 pt-2 pb-3 glass-strong rounded-b-2xl">
      <div className="flex items-center gap-2 sm:gap-3" aria-label="Match date navigation">
        <button
          type="button"
          className={controlClass}
          onClick={() => onDateChange(shiftDate(selectedDate, -1))}
          aria-label="Previous day"
        >
          <FiChevronLeft aria-hidden="true" className="text-xl" />
        </button>

        <motion.div
          key={selectedDate}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-center"
          style={{
            background: 'rgba(18,226,154,0.12)',
            borderColor: 'rgba(18,226,154,0.36)',
            color: 'var(--color-emerald)',
          }}
          aria-live="polite"
        >
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">Selected date</div>
          <div className="truncate font-display text-sm font-semibold">{dateLabel(selectedDate)}</div>
        </motion.div>

        <label className={`${controlClass} relative cursor-pointer`} aria-label="Choose a date">
          <FiCalendar aria-hidden="true" className="text-lg" />
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => onDateChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Choose match date"
          />
        </label>

        <button
          type="button"
          className={controlClass}
          onClick={() => onDateChange(shiftDate(selectedDate, 1))}
          aria-label="Next day"
        >
          <FiChevronRight aria-hidden="true" className="text-xl" />
        </button>
      </div>

      <AnimatePresence>
        {!isToday && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={() => onDateChange(today)}
            className="fixed bottom-24 right-5 z-30 rounded-full px-4 py-3 text-sm font-semibold shadow-lg lg:bottom-8 lg:right-8"
            style={{ background: 'var(--color-emerald)', color: '#06070A', boxShadow: '0 10px 30px rgba(18,226,154,0.25)' }}
          >
            Today
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
