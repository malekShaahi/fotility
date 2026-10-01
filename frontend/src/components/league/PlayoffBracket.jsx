import { Trophy } from 'lucide-react'
import TeamLogo from '@/components/ui/TeamLogo'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { formatKickoffTime, formatKickoffDate } from '@/utils/formatters'
import Countdown from '@/components/ui/Countdown'

/**
 * Compact bracket match card.
 * Renders two team rows with their scores.
 * Shows kickoff date/time for upcoming matches.
 */
function BracketMatch({ match, label }) {
  const { language } = useLanguage()
  if (!match) {
    return (
      <div
        className="rounded-lg px-3 py-2 text-xs text-[var(--color-muted-dim)]"
        style={{ background: 'color-mix(in srgb, var(--color-white) 2%, transparent)', border: '1px dashed color-mix(in srgb, var(--color-white) 8%, transparent)' }}
      >
        {label ? `${label} · ` : ''}TBD
      </div>
    )
  }
  const home = match.home ?? { name: 'TBD' }
  const away = match.away ?? { name: 'TBD' }
  const homeScore = home.score
  const awayScore = away.score
  const isUpcoming = match.status === 'UPCOMING'
  const homeWins = !isUpcoming && homeScore != null && awayScore != null && Number(homeScore) > Number(awayScore)
  const awayWins = !isUpcoming && homeScore != null && awayScore != null && Number(awayScore) > Number(homeScore)

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
      title={label}
    >
      {/* Show kickoff info for upcoming matches */}
      {isUpcoming && match.kickoff && (
        <div className="flex flex-col items-center py-1.5 border-b border-white/5">
          <Countdown kickoff={match.kickoff} className="text-xs" fallback={<span className="text-xs text-[var(--color-muted-dim)]">{formatKickoffDate(match.kickoff, language)}</span>} />
          <span className="text-xs font-mono font-medium text-[var(--color-electric)]">{formatKickoffTime(match.kickoff, language)}</span>
        </div>
      )}
      <Row team={home} score={homeScore} won={homeWins} language={language} />
      <div style={{ height: 1, background: 'color-mix(in srgb, var(--color-white) 5%, transparent)' }} />
      <Row team={away} score={awayScore} won={awayWins} language={language} />
    </div>
  )
}

function Row({ team, score, won, language }) {
  const name = getLocalizedName(team, language) || 'TBD'
  return (
    <div className="flex items-center gap-2 px-2.5 py-1.5 min-w-0">
      <TeamLogo name={team?.name ?? 'TBD'} src={team?.logo} size={18} />
      <span
        className="text-[12px] truncate flex-1"
        style={{ fontWeight: won ? 600 : 400, color: won ? 'var(--color-white)' : 'var(--color-muted)' }}
      >
        {name}
      </span>
      <span
        className="font-mono text-[12px] tabular-nums w-5 text-end"
        style={{ color: won ? 'var(--color-emerald)' : 'var(--color-muted)', fontWeight: 600 }}
      >
        {score != null ? score : ''}
      </span>
    </div>
  )
}

/**
 * A single column of matches in one round.
 * `side` is 'left' or 'right' — only affects ordering for visual symmetry.
 */
function RoundColumn({ title, matches, side }) {
  const ordered = side === 'right' ? [...matches].reverse() : matches
  return (
    <div className="flex flex-col justify-around gap-3 flex-1 min-w-[170px]">
      <div className="text-xs uppercase tracking-wider text-[var(--color-muted-dim)] font-mono text-center">
        {title}
      </div>
      <div className="flex flex-col gap-3">
        {ordered.map((m, i) => (
          <BracketMatch key={m?.id ?? i} match={m} />
        ))}
      </div>
    </div>
  )
}

/**
 * Renders the playoff bracket for a tournament.
 */
export default function PlayoffBracket({ playoffs = [] }) {
  const { t } = useLanguage()
  if (!Array.isArray(playoffs) || !playoffs.length) {
    return (
      <div
        className="rounded-2xl p-6 text-center text-sm text-[var(--color-muted)]"
        style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
      >
        <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'color-mix(in srgb, var(--color-white) 4%, transparent)' }}>
          <Trophy className="w-5 h-5 text-[var(--color-muted)]" />
        </div>
        No playoff fixtures yet.
      </div>
    )
  }

  const byCode = (code) => (playoffs.find((p) => p?.code === code) || { matches: [] }).matches

  const r16 = byCode('1/16')
  const r8 = byCode('1/8')
  const r4 = byCode('1/4')
  const r2 = byCode('1/2')
  const finalM = byCode('final')
  const bronzeM = byCode('bronze')

  const split = (arr) => {
    const list = Array.isArray(arr) ? arr : []
    const mid = Math.ceil(list.length / 2)
    return { left: list.slice(0, mid), right: list.slice(mid) }
  }

  const r16s = split(r16)
  const r8s = split(r8)
  const r4s = split(r4)
  const r2s = split(r2)

  const finalMatch = finalM?.[0] ?? null
  const bronzeMatch = bronzeM?.[0] ?? null

  const hasFullBracket =
    r16s.left.length > 0 &&
    (r16s.right.length > 0 || r8s.right.length > 0 || r4s.right.length > 0 || r2s.right.length > 0)

  if (!hasFullBracket) {
    return (
      <div className="space-y-4">
        {playoffs.map((stage) => (
          <div
            key={stage?.code}
            className="rounded-2xl p-4"
            style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
          >
            <h3 className="font-bold mb-3 text-sm">{stage?.stage || stage?.code}</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {(stage?.matches ?? []).map((m) => (
                <BracketMatch key={m?.id} match={m} label={stage?.stage} />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  const LEFT_ROUNDS = [
    { code: '1/16', title: 'Round of 32', matches: r16s.left },
    { code: '1/8', title: 'Round of 16', matches: r8s.left },
    { code: '1/4', title: 'Quarter-finals', matches: r4s.left },
    { code: '1/2', title: 'Semi-finals', matches: r2s.left },
  ].filter((r) => r.matches.length > 0)

  const RIGHT_ROUNDS = [
    { code: '1/2', title: 'Semi-finals', matches: r2s.right },
    { code: '1/4', title: 'Quarter-finals', matches: r4s.right },
    { code: '1/8', title: 'Round of 16', matches: r8s.right },
    { code: '1/16', title: 'Round of 32', matches: r16s.right },
  ].filter((r) => r.matches.length > 0)

  return (
    <div
      className="rounded-2xl p-4 lg:p-6 overflow-x-auto"
      style={{ background: 'color-mix(in srgb, var(--color-white) 2%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
    >
      <div className="flex items-stretch gap-3 lg:gap-5 min-w-max">
        {LEFT_ROUNDS.map((r) => (
          <RoundColumn key={`L-${r.code}`} title={r.title} matches={r.matches} side="left" />
        ))}

        {/* Center: Final + Bronze */}
        <div className="flex flex-col justify-center gap-3 px-2 lg:px-3 min-w-[180px]">
          <div className="text-xs uppercase tracking-wider text-[var(--color-muted-dim)] font-mono text-center">
            Final
          </div>
          <div
            className="rounded-xl px-1 py-1"
            style={{
              background: 'var(--color-primary-a8)',
              border: '1px solid var(--color-primary-a30)',
              boxShadow: '0 0 0 4px var(--color-primary-a4)',
            }}
          >
            <BracketMatch match={finalMatch} label={t('round.finalLabel')} />
          </div>

          {bronzeMatch && (
            <>
              <div className="text-xs uppercase tracking-wider text-[var(--color-muted-dim)] font-mono text-center mt-1">
                Bronze
              </div>
              <BracketMatch match={bronzeMatch} label={t('round.thirdPlace')} />
            </>
          )}
        </div>

        {RIGHT_ROUNDS.map((r) => (
          <RoundColumn key={`R-${r.code}`} title={r.title} matches={r.matches} side="right" />
        ))}
      </div>
    </div>
  )
}