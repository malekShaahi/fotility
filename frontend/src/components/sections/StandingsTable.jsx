import { Trophy } from 'lucide-react'
import TeamLogo from '@/components/ui/TeamLogo'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'
import { teamLogoUrl } from '@/utils/images'

// Fits any phone width with no sideways scrolling: below 480px the W / D / L
// columns are hidden (P, GD and Pts carry the story) and the team name takes
// the free space and truncates. From 480px up, every column is shown.
const WDL = 'max-[479px]:hidden'

export default function StandingsTable({ rows }) {
  const { language, t } = useLanguage()
  const list = Array.isArray(rows) ? rows : []
  return (
    <div className="rounded-2xl overflow-hidden glass">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wide text-[var(--color-muted)] border-b border-white/5 bg-white/[.02]">
            <th className="w-9 text-start font-medium py-2.5 ps-3 pe-1">{t('standings.position')}</th>
            <th className="text-start font-medium py-2.5 px-2">{t('standings.team')}</th>
            <th className="text-center font-medium py-2.5 px-1.5">{t('standings.played')}</th>
            <th className={`text-center font-medium py-2.5 px-1.5 ${WDL}`}>{t('standings.wins')}</th>
            <th className={`text-center font-medium py-2.5 px-1.5 ${WDL}`}>{t('standings.draws')}</th>
            <th className={`text-center font-medium py-2.5 px-1.5 ${WDL}`}>{t('standings.losses')}</th>
            <th className="text-center font-medium py-2.5 px-1.5">{t('standings.goalDiff')}</th>
            <th className="text-center font-medium py-2.5 ps-1.5 pe-3">{t('standings.points')}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => {
            const gf = Number(r?.gf ?? 0)
            const ga = Number(r?.ga ?? 0)
            const gd = gf - ga
            const position = i + 1
            const name = getLocalizedName(r, language) || '—'

            return (
              <tr
                key={r?.teamId ?? r?.name ?? i}
                className="border-b border-white/[0.03] last:border-0 hover:bg-white/[.025] transition-colors"
              >
                <td className="py-2.5 ps-3 pe-1">
                  {position <= 3 ? (
                    <Trophy className="w-3.5 h-3.5 text-[var(--color-muted)]" aria-label={String(position)} />
                  ) : (
                    <span className="block w-3.5 text-center font-mono text-[var(--color-muted)]">{position}</span>
                  )}
                </td>
                {/* max-w-0 + w-full lets the cell absorb the free width and truncate. */}
                <td className="w-full max-w-0 py-2.5 px-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <TeamLogo name={r?.name} src={r?.teamId != null ? teamLogoUrl(r.teamId) : null} size={26} />
                    <span className="min-w-0 truncate font-medium">{name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-1.5 text-center font-mono">{r?.played ?? 0}</td>
                <td className={`py-2.5 px-1.5 text-center font-mono ${WDL}`}>{r?.wins ?? 0}</td>
                <td className={`py-2.5 px-1.5 text-center font-mono ${WDL}`}>{r?.draws ?? 0}</td>
                <td className={`py-2.5 px-1.5 text-center font-mono ${WDL}`}>{r?.losses ?? 0}</td>
                <td
                  className="py-2.5 px-1.5 text-center font-mono"
                  style={{ color: gd > 0 ? 'var(--color-emerald)' : gd < 0 ? 'var(--color-red)' : 'var(--color-muted)' }}
                >
                  {gd > 0 ? `+${gd}` : gd}
                </td>
                <td className="py-2.5 ps-1.5 pe-3 text-center">
                  <span className="inline-flex min-w-8 justify-center rounded-lg bg-white/[.05] px-1.5 py-1 font-mono font-bold">{r?.pts ?? 0}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
