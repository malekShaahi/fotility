import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import TeamLogo from '@/components/ui/TeamLogo'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import {
  TrendingUp, Calendar, Target, BarChart2,
  Zap, Clock, ChevronRight
} from 'lucide-react'

// ─── Helpers ──────────────────────────────────────────────────────

function logoUrl(id) {
  if (id == null) return null
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${id}_small.png`
}

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function fmtDateShort(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString([], { month: 'short', year: 'numeric' })
}

// ─── Sub-components ───────────────────────────────────────────────

/** Colored score pill — green for win, red for loss, gray for draw */
function ScorePill({ score, result }) {
  if (score == null) {
    return (
      <span className="text-xs font-mono text-[var(--color-muted-dim)]">--</span>
    )
  }
  const bg =
    result === 'home'
      ? 'var(--color-primary-a15)'
      : result === 'away'
        ? 'rgba(239,68,68,0.15)'
        : 'color-mix(in srgb, var(--color-white) 5%, transparent)'
  const color =
    result === 'home'
      ? 'var(--color-emerald)'
      : result === 'away'
        ? 'var(--color-red)'
        : 'var(--color-muted)'
  const bold = result !== 'draw'

  return (
    <span
      className="inline-flex items-center justify-center min-w-[52px] px-2.5 py-1 rounded-lg font-display font-semibold text-sm tabular-nums"
      style={{ background: bg, color }}
    >
      {score}
    </span>
  )
}

/** W / D / L form badge */
function FormBadge({ type }) {
  const isW = type === 'home'
  const isL = type === 'away'
  const label = isW ? 'W' : isL ? 'L' : 'D'
  const bg = isW ? 'var(--color-primary-a18)' : isL ? 'rgba(239,68,68,0.18)' : 'color-mix(in srgb, var(--color-white) 6%, transparent)'
  const color = isW ? 'var(--color-emerald)' : isL ? 'var(--color-red)' : 'var(--color-muted)'

  return (
    <span
      className="inline-flex items-center justify-center w-[26px] h-[26px] rounded-md font-display font-bold text-xs"
      style={{ background: bg, color }}
    >
      {label}
    </span>
  )
}

/** Stat row */
function StatRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <div className="flex items-center gap-2 text-[var(--color-muted)]">
        <Icon className="w-3.5 h-3.5" />
        <span className="text-xs">{label}</span>
      </div>
      <span className="text-xs font-semibold tabular-nums">{value}</span>
    </div>
  )
}

/** Divider */
function Divider() {
  return <div className="h-px w-full my-1" style={{ background: 'color-mix(in srgb, var(--color-white) 6%, transparent)' }} />
}

// ─── Main Component ───────────────────────────────────────────────

export default function HeadToHead({ data, homeTeam, awayTeam }) {
  const { language, t } = useLanguage()
  const matches = data?.matches
  const stats = data?.stats
  const formStrip = data?.formStrip
  const lastMatch = data?.lastMatch

  // ── Empty state ──
  if (!Array.isArray(matches) || !matches.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[var(--color-muted)]">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}
        >
          <TrendingUp className="w-6 h-6" />
        </div>
        <p className="text-sm font-medium mb-1">{t('h2h.noPreviousMeetings')}</p>
        <p className="text-xs text-[var(--color-muted-dim)]">{t('h2h.noPreviousMeetingsDesc')}</p>
      </div>
    )
  }

  const homeName = homeTeam?.name || 'Home'
  const awayName = awayTeam?.name || 'Away'
  const homeId = homeTeam?.id
  const awayId = awayTeam?.id
  const hw = stats?.homeWins ?? 0
  const aw = stats?.awayWins ?? 0
  const dr = stats?.draws ?? 0
  const total = stats?.totalMatches ?? matches.length
  const homeLeading = hw > aw
  const awayLeading = aw > hw

  return (
    <div className="space-y-3">
      {/* ── 1. SUMMARY CARD ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl p-4"
        style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}
      >
        <div className="flex items-center">
          {/* Home team */}
          <Link to={`/team/${homeId}`} className={`flex flex-col items-center flex-1 gap-1.5 ${homeLeading ? 'scale-105' : ''}`}>
            <TeamLogo name={homeName} src={logoUrl(homeId)} size={40} />
            <span className="text-xs font-semibold text-center truncate max-w-full leading-tight hover:text-[var(--color-emerald)] transition-colors">
              {homeName}
            </span>
            <span
              className="font-display text-2xl font-bold tabular-nums leading-none"
              style={{ color: homeLeading ? 'var(--color-emerald)' : 'var(--color-white)' }}
            >
              {hw}
            </span>
            <span className="text-xs text-[var(--color-muted-dim)] uppercase tracking-wider">{t('h2h.wins')}</span>
          </Link>

          {/* Center: Draws + Total */}
          <div className="flex flex-col items-center gap-1.5 px-3 shrink-0">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}
            >
              <span className="font-display text-lg font-bold tabular-nums text-[var(--color-muted)]">{dr}</span>
            </div>
            <span className="text-xs text-[var(--color-muted-dim)]">{t('h2h.draws')}</span>
          </div>

          {/* Away team */}
          <Link to={`/team/${awayId}`} className={`flex flex-col items-center flex-1 gap-1.5 ${awayLeading ? 'scale-105' : ''}`}>
            <TeamLogo name={awayName} src={logoUrl(awayId)} size={40} />
            <span className="text-xs font-semibold text-center truncate max-w-full leading-tight hover:text-[var(--color-emerald)] transition-colors">
              {awayName}
            </span>
            <span
              className="font-display text-2xl font-bold tabular-nums leading-none"
              style={{ color: awayLeading ? 'var(--color-red)' : 'var(--color-white)' }}
            >
              {aw}
            </span>
            <span className="text-xs text-[var(--color-muted-dim)] uppercase tracking-wider">{t('h2h.wins')}</span>
          </Link>
        </div>

        {/* Total matches */}
        <div className="text-center mt-3 pt-3" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}>
          <span className="text-xs font-mono text-[var(--color-muted-dim)]">
            {total} {total !== 1 ? t('h2h.previousMeetings') : t('h2h.previousMeeting')}
          </span>
        </div>
      </motion.div>

      {/* ── 2. FORM STRIP ── */}
      {Array.isArray(formStrip) && formStrip.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="rounded-2xl p-4"
          style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-3.5 h-3.5 text-[var(--color-muted)]" />
            <span className="text-xs font-semibold">{t('h2h.recentForm')}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {formStrip.map((r, i) => (
              <FormBadge key={i} type={r} />
            ))}
          </div>
          <div className="flex items-center gap-4 mt-2.5 pt-2.5" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--color-emerald)' }} />
              <span className="text-xs text-[var(--color-muted-dim)]">{homeName}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--color-muted)' }} />
              <span className="text-xs text-[var(--color-muted-dim)]">Draw</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--color-red)' }} />
              <span className="text-xs text-[var(--color-muted-dim)]">{awayName}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── 3. LAST MATCH ── */}
      {lastMatch && lastMatch.finished && lastMatch.scoreStr && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          className="rounded-2xl p-4 relative overflow-hidden"
          style={{
            background: 'color-mix(in srgb, var(--color-white) 3%, transparent)',
            border: '1px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
          }}
        >
          {/* Accent line */}
          <div
            className="absolute top-0 left-0 right-0 h-[2px]"
            style={{
              background: lastMatch.result === 'home'
                ? 'var(--color-emerald)'
                : lastMatch.result === 'away'
                  ? 'var(--color-red)'
                  : 'var(--color-muted)',
              opacity: 0.6,
            }}
          />

          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-3.5 h-3.5 text-[var(--color-muted)]" />
            <span className="text-xs font-semibold">{t('h2h.lastMeeting')}</span>
          </div>

          {/* Competition + Date */}
          <div className="flex items-center justify-between mb-3">
            {lastMatch.league && (
              <span
                className="text-xs font-medium px-2 py-0.5 rounded-md"
                style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)', color: 'var(--color-muted)' }}
              >
                {lastMatch.league}
              </span>
            )}
            {lastMatch.date && (
              <span className="text-xs font-mono text-[var(--color-muted-dim)]">
                {fmtDate(lastMatch.date)}
              </span>
            )}
          </div>

          {/* Teams + Score */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <TeamLogo name={lastMatch.home.name} src={logoUrl(lastMatch.home.id)} size={24} />
              <span className="text-xs font-medium truncate">{getLocalizedName(lastMatch.home, language) || lastMatch.home.name}</span>
            </div>

            <ScorePill
              score={lastMatch.scoreStr}
              result={lastMatch.result}
            />

            <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
              <span className="text-xs font-medium truncate text-end">{getLocalizedName(lastMatch.away, language) || lastMatch.away.name}</span>
              <TeamLogo name={lastMatch.away.name} src={logoUrl(lastMatch.away.id)} size={24} />
            </div>
          </div>

          {/* Winner label */}
          {lastMatch.result && lastMatch.result !== 'draw' && (
            <div className="text-center mt-2.5">
              <span
                className="text-xs font-medium"
                style={{
                  color: lastMatch.result === 'home' ? 'var(--color-emerald)' : 'var(--color-red)',
                }}
              >
                {lastMatch.result === 'home' ? homeName : awayName} won
              </span>
            </div>
          )}
          {lastMatch.result === 'draw' && (
            <div className="text-center mt-2.5">
              <span className="text-xs font-medium text-[var(--color-muted)]">Draw</span>
            </div>
          )}
        </motion.div>
      )}

      {/* ── 4. STATISTICS ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.15 }}
        className="rounded-2xl p-4"
        style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 6%, transparent)' }}
      >
        <div className="flex items-center gap-2 mb-2">
          <BarChart2 className="w-3.5 h-3.5 text-[var(--color-muted)]" />
          <span className="text-xs font-semibold">{t('h2h.statistics')}</span>
        </div>
        <div>
          <StatRow icon={Target} label={t('h2h.totalMatches')} value={total} />
          <Divider />
          <StatRow icon={TrendingUp} label={`${homeName} ${t('h2h.wins')}`} value={hw} />
          <Divider />
          <StatRow icon={TrendingUp} label={`${awayName} ${t('h2h.wins')}`} value={aw} />
          <Divider />
          <StatRow icon={Clock} label={t('h2h.draws')} value={dr} />
          <Divider />
          <StatRow icon={Zap} label={`${homeName} Goals`} value={stats?.homeGoals ?? 0} />
          <Divider />
          <StatRow icon={Zap} label={`${awayName} Goals`} value={stats?.awayGoals ?? 0} />
          <Divider />
          <StatRow icon={BarChart2} label={t('h2h.avgGoalsPerMatch')} value={stats?.avgGoals ?? '0.0'} />
          <Divider />
          <StatRow
            icon={Target}
            label={t('h2h.biggestWin')}
            value={
              stats?.biggestVictory
                ? `${stats.biggestVictory.scoreStr}`
                : '—'
            }
          />
          <Divider />
          <StatRow
            icon={Zap}
            label={`${homeName} ${t('h2h.longestStreak')}`}
            value={`${stats?.longestHomeWinStreak ?? 0}`}
          />
          <Divider />
          <StatRow
            icon={Zap}
            label={`${awayName} ${t('h2h.longestStreak')}`}
            value={`${stats?.longestAwayWinStreak ?? 0}`}
          />
          <Divider />
          <StatRow
            icon={Calendar}
            label={t('h2h.lastMeeting')}
            value={stats?.lastMeetingDate ? fmtDateShort(stats.lastMeetingDate) : '—'}
          />
        </div>
      </motion.div>

      {/* ── 5. RESULTS HISTORY ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.2 }}
      >
        <div className="flex items-center gap-2 mb-3 px-1">
          <Calendar className="w-3.5 h-3.5 text-[var(--color-muted)]" />
          <span className="text-xs font-semibold">{t('h2h.allPreviousMeetings')}</span>
          <span className="text-xs font-mono text-[var(--color-muted-dim)] ml-auto">
            {matches.length}
          </span>
        </div>

        <div className="space-y-2">
          {matches.map((m, i) => {
            // Skip first match if it was already shown as "Last Match"
            if (i === 0 && lastMatch && lastMatch.finished) return null

            return (
              <motion.div
                key={`h2h-${m.date}-${i}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: 0.22 + i * 0.02 }}
                className="rounded-xl px-3.5 py-3"
                style={{
                  background: 'color-mix(in srgb, var(--color-white) 2%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--color-white) 4%, transparent)',
                }}
              >
                {/* Competition + Date */}
                <div className="flex items-center justify-between mb-2">
                  {m.league ? (
                    <span
                      className="text-xs font-medium px-1.5 py-px rounded"
                      style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)', color: 'var(--color-muted)' }}
                    >
                      {m.league}
                    </span>
                  ) : <span />}
                  {m.date && (
                    <span className="text-xs font-mono text-[var(--color-muted-dim)]">
                      {fmtDate(m.date)}
                    </span>
                  )}
                </div>

                {/* Teams + Score */}
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <TeamLogo name={m.home.name} src={logoUrl(m.home.id)} size={18} />
                    <span className="text-xs font-medium truncate">{getLocalizedName(m.home, language) || m.home.name}</span>
                  </div>

                  <ScorePill
                    score={m.scoreStr}
                    result={m.result}
                  />

                  <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
                    <span className="text-xs font-medium truncate text-end">{getLocalizedName(m.away, language) || m.away.name}</span>
                    <TeamLogo name={m.away.name} src={logoUrl(m.away.id)} size={18} />
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}