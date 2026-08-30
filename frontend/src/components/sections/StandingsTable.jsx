import { Trophy } from 'lucide-react'
import TeamLogo from '@/components/ui/TeamLogo'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'

export default function StandingsTable({ rows }) {
  const { language, t } = useLanguage()
  const list = Array.isArray(rows) ? rows : []
  return (
    <div className="rounded-2xl overflow-hidden glass overflow-x-auto">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-[var(--color-muted)] border-b border-white/5 bg-white/[.02]">
            <th className="text-start font-medium py-3 px-3">{t('standings.position')}</th>
            <th className="text-start font-medium py-3 px-3">{t('standings.team')}</th>
            <th className="text-center font-medium py-3 px-2">{t('standings.played')}</th>
            <th className="text-center font-medium py-3 px-2">{t('standings.wins')}</th>
            <th className="text-center font-medium py-3 px-2">{t('standings.draws')}</th>
            <th className="text-center font-medium py-3 px-2">{t('standings.losses')}</th>
            <th className="text-center font-medium py-3 px-2">{t('standings.goalDiff')}</th>
            <th className="text-center font-medium py-3 px-3">{t('standings.points')}</th>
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
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    {position <= 3 ? (
                      <Trophy
                        className="w-3.5 h-3.5 text-[var(--color-muted)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="w-3.5 text-center font-mono text-[var(--color-muted)]">
                        {position}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo
                      name={r?.name}
                      src={r?.teamId != null
                        ? `https://images.fotmob.com/image_resources/logo/teamlogo/${r.teamId}.png`
                        : null}
                      size={30}
                    />
                    <span className="font-medium truncate">{name}</span>
                  </div>
                </td>
                <td className="py-3 px-2 text-center font-mono">{r?.played ?? 0}</td>
                <td className="py-3 px-2 text-center font-mono">{r?.wins ?? 0}</td>
                <td className="py-3 px-2 text-center font-mono">{r?.draws ?? 0}</td>
                <td className="py-3 px-2 text-center font-mono">{r?.losses ?? 0}</td>
                <td
                  className="py-3 px-2 text-center font-mono"
                  style={{
                    color: gd > 0 ? 'var(--color-emerald)' : gd < 0 ? 'var(--color-red)' : 'var(--color-muted)',
                  }}
                >
                  {gd > 0 ? `+${gd}` : gd}
                </td>
                <td className="py-3 px-3 text-center">
                  <span className="inline-flex min-w-9 justify-center rounded-lg bg-white/[.05] px-2 py-1 font-mono font-bold">
                    {r?.pts ?? 0}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
