import { useState, useRef, useEffect } from 'react'
import { m as motion, AnimatePresence } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { toLocalISODate } from '@/utils/dateGroups'
import { useLanguage } from '@/context/LanguageContext'

function shiftDate(iso, offset) {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + offset)
  return toLocalISODate(date)
}

function dateLabel(iso) {
  const date = new Date(`${iso}T00:00:00`)
  const today = toLocalISODate(new Date())
  const locale = typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'fa-IR' : 'en-US'
  const formatted = date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
  const todayLabel = locale === 'fa-IR' ? 'امروز' : 'Today'
  if (iso === today) return `${todayLabel} \u00b7 ${formatted}`
  return formatted
}

// Months and weekdays now generated via Intl for full locale support

function CustomCalendar({ selectedDate, onDateChange, onClose }) {
  const [viewDate, setViewDate] = useState(() => new Date(`${selectedDate}T00:00:00`))
  const today = toLocalISODate(new Date())

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1))
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1))

  const selectDay = (day) => {
    const d = new Date(year, month, day)
    onDateChange(toLocalISODate(d))
    onClose()
  }

  const goToday = () => {
    setViewDate(new Date())
    onDateChange(today)
    onClose()
  }

  const days = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let d = 1; d <= daysInMonth; d++) days.push(d)

  const isSelected = (day) => {
    if (!day) return false
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return iso === selectedDate
  }

  const isToday = (day) => {
    if (!day) return false
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return iso === today
  }

  return (
    <div className="absolute end-0 top-full mt-2 z-50 w-72 overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-surface)] p-3 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="‹" onClick={prevMonth} className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-white/10">
          <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
        </button>
        <span className="text-sm font-semibold">{new Date(year, month, 1).toLocaleDateString(typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'fa-IR' : 'en-US', { month: 'long', year: 'numeric' })}</span>
        <button type="button" aria-label="›" onClick={nextMonth} className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-white/10">
          <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-0.5">
        {(typeof document !== 'undefined' && document.documentElement.lang === 'fa'
        ? ['ی','د','س','چ','پ','ج','ش']
        : ['Su','Mo','Tu','We','Th','Fr','Sa']).map((wd) => (
          <div key={wd} className="py-1 text-center text-xs font-semibold uppercase tracking-wider text-[var(--color-muted-dim)]">
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day, i) => (
          <button
            type="button"
            key={i}
            disabled={!day}
            onClick={() => day && selectDay(day)}
            className={`grid h-10 place-items-center rounded-lg text-sm font-medium transition ${
              !day ? 'invisible' :
              isSelected(day)
                ? 'bg-[var(--color-emerald)] text-[#06070A] font-bold'
                : isToday(day)
                  ? 'bg-[var(--color-primary-a15)] text-[var(--color-emerald)] hover:bg-[var(--color-primary-a25)]'
                  : 'text-[var(--color-white)] hover:bg-white/8'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={goToday}
        className="mt-3 w-full rounded-xl bg-[var(--color-primary-a10)] py-2 text-xs font-semibold text-[var(--color-emerald)] transition hover:bg-[var(--color-primary-a18)]"
      >
        {typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'برو به امروز' : 'Go to today'}
      </button>
    </div>
  )
}

export default function DateNavigation({ selectedDate, onDateChange }) {
  const { t } = useLanguage()
  const todayIso = toLocalISODate(new Date())
  const quick = [
    { key: 'yesterday', iso: shiftDate(todayIso, -1) },
    { key: 'today', iso: todayIso },
    { key: 'tomorrow', iso: shiftDate(todayIso, 1) },
  ]
  const [calendarOpen, setCalendarOpen] = useState(false)
  const calendarRef = useRef(null)
  const controlClass = 'h-11 w-11 shrink-0 rounded-full grid place-items-center text-[var(--color-emerald)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-white)_8%,transparent)] active:scale-95'

  useEffect(() => {
    if (!calendarOpen) return
    const handleClick = (e) => {
      if (calendarRef.current && !calendarRef.current.contains(e.target)) {
        setCalendarOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [calendarOpen])

  return (
    <div className="sticky sticky-below-header z-20 -mx-1 mb-6 rounded-3xl px-2 pt-2 pb-2.5 glass-strong">
      <div className="flex items-center gap-2 sm:gap-3" aria-label="Match date navigation">
        <button
          type="button"
          className={controlClass}
          onClick={() => onDateChange(shiftDate(selectedDate, -1))}
          aria-label={typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'روز قبل' : 'Previous day'}
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
        </button>

        <motion.div
          key={selectedDate}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="min-w-0 flex-1 px-2 py-1 text-center"
          aria-live="polite"
        >
          <div className="truncate font-display text-base font-semibold tracking-tight">{dateLabel(selectedDate)}</div>
        </motion.div>

        <div ref={calendarRef} className="relative">
          <button
            type="button"
            className={controlClass}
            onClick={() => setCalendarOpen((o) => !o)}
            aria-label={typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'انتخاب تاریخ' : 'Choose a date'}
          >
            <Calendar aria-hidden="true" className="h-5 w-5" />
          </button>
          <AnimatePresence>
            {calendarOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
              >
                <CustomCalendar
                  selectedDate={selectedDate}
                  onDateChange={onDateChange}
                  onClose={() => setCalendarOpen(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          className={controlClass}
          onClick={() => onDateChange(shiftDate(selectedDate, 1))}
          aria-label={typeof document !== 'undefined' && document.documentElement.lang === 'fa' ? 'روز بعد' : 'Next day'}
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
        </button>
      </div>
      {/* One-tap shortcuts: most people only ever want yesterday, today or tomorrow. */}
      <div className="mt-2 flex items-center gap-2" role="group">
        {quick.map(({ key, iso }) => (
          <button
            key={key}
            type="button"
            onClick={() => onDateChange(iso)}
            aria-pressed={selectedDate === iso}
            className={`min-h-10 flex-1 rounded-xl border px-3 text-sm font-semibold transition ${
              selectedDate === iso
                ? 'border-[var(--color-emerald)]/50 bg-[var(--color-primary-a14)] text-[var(--color-emerald)]'
                : 'border-white/10 text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-white)]'
            }`}
          >
            {t(`common.${key}`)}
          </button>
        ))}
      </div>
    </div>
  )
}
