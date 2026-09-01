import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, Calendar, ChevronDown } from 'lucide-react'
import MatchCard from '@/components/ui/MatchCard'
import GlassCard from '@/components/ui/GlassCard'
import DateNavigation from '@/components/matches/DateNavigation'
import useDateMatches from '@/hooks/useDateMatches'
import { useLanguage } from '@/context/LanguageContext'
import { toLocalISODate } from '@/utils/dateGroups'
import { getLeagueIcon } from '@/utils/leagueIcons'

function MatchSkeletons() {
  return (
    <div className="space-y-3" {...{"aria-label": "Loading matches"}} aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="skeleton h-28 rounded-3xl" />
      ))}
    </div>
  )
}

function LeagueLogo({ name, src }) {
  const [imageFailed, setImageFailed] = useState(false)
  const Icon = getLeagueIcon(name)

  useEffect(() => setImageFailed(false), [src])

  return (
    <span
      className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/8 bg-white/5"
      aria-hidden="true"
    >
      {src && !imageFailed ? (
        <img
          src={src}
          alt=""
          className="h-6 w-6 object-contain"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <Icon className="h-4 w-4 text-[var(--color-muted)]" />
      )}
    </span>
  )
}

function LeagueSection({ league, collapsed, onToggle }) {
  const { t } = useLanguage()
  const contentId = `league-matches-${String(league.key).replace(/[^a-zA-Z0-9_-]/g, '-')}`

  return (
    <motion.section layout="position" className="rounded-2xl">
      <button
        type="button"
        onClick={onToggle}
        className="glass flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors hover:border-white/15 sm:px-4"
        aria-expanded={!collapsed}
        aria-controls={contentId}
      >
        <LeagueLogo name={league.name} src={league.logo} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-semibold text-[var(--color-white)]">
            {league.name}
          </span>
          <span className="block text-[10px] text-[var(--color-muted)]">
            {league.matches.length} {league.matches.length === 1 ? t('common.matchSingular') : t('common.matchPlural')}
          </span>
        </span>
        <motion.span
          animate={{ rotate: collapsed ? -90 : 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/4 text-[var(--color-muted)]"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            id={contentId}
            key="matches"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.24, ease: [0.4, 0, 0.2, 1] },
              opacity: { duration: 0.18, ease: 'easeOut' },
            }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 gap-3 pt-3 lg:grid-cols-2">
              {league.matches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

export default function Matches() {
  const { t } = useLanguage()
  const today = useMemo(() => toLocalISODate(new Date()), [])
  const { selectedDate, selectDate, matches, isLoading, error, retry } = useDateMatches(today)
  const [collapsedLeagues, setCollapsedLeagues] = useState(() => new Set())
  const isToday = selectedDate === today

  const leagues = useMemo(() => {
    const grouped = new Map()

    matches.forEach((match) => {
      const name = match?.leagueName?.trim() || t('common.otherMatches')
      const key = match?.leagueId != null
        ? `league-${match.leagueId}`
        : `league-name-${name.toLocaleLowerCase()}`

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          id: match?.leagueId,
          name,
          logo: match?.leagueLogo || (match?.leagueId != null
            ? `https://images.fotmob.com/image_resources/logo/leaguelogo/${match.leagueId}.png`
            : null),
          matches: [],
        })
      }

      grouped.get(key).matches.push(match)
    })

    return Array.from(grouped.values())
  }, [matches])

  useEffect(() => {
    // A newly selected day starts with every competition open.
    setCollapsedLeagues(new Set())
  }, [selectedDate])

  const toggleLeague = (key) => {
    setCollapsedLeagues((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div>
      <div className="mb-3 flex min-h-10 items-start justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Matches</h1>
        <div className="flex min-h-9 min-w-[4.5rem] justify-end">
          <AnimatePresence initial={false}>
            {!isToday && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.92, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onClick={() => selectDate(today)}
                className="rounded-xl px-3.5 py-2 text-sm font-semibold shadow-lg"
                style={{
                  background: 'var(--color-emerald)',
                  color: '#06070A',
                  boxShadow: '0 8px 24px var(--color-primary-a20)',
                }}
              >
                Today
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <DateNavigation selectedDate={selectedDate} onDateChange={selectDate} />

      {isLoading ? <MatchSkeletons /> : error ? (
        <GlassCard className="p-10 text-center">
          <CircleAlert className="mx-auto mb-3 text-2xl text-[var(--color-red)]" aria-hidden="true" />
          <p className="text-sm text-[var(--color-muted)]">We couldn’t load matches for this date.</p>
          <button type="button" onClick={retry} className="mt-3 text-sm font-semibold text-[var(--color-emerald)]">
            Try again
          </button>
        </GlassCard>
      ) : leagues.length > 0 ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="space-y-5"
          >
            {leagues.map((league) => (
              <LeagueSection
                key={league.key}
                league={league}
                collapsed={collapsedLeagues.has(league.key)}
                onToggle={() => toggleLeague(league.key)}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      ) : (
        <GlassCard className="p-10 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/4">
            <Calendar className="text-2xl text-[var(--color-muted)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--color-muted)]">No matches scheduled</p>
          <p className="mt-1 text-xs text-[var(--color-muted-dim)]">Try selecting a different date</p>
        </GlassCard>
      )}
    </div>
  )
}
