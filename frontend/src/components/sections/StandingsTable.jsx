export default function StandingsTable({ rows }) {
  const list = Array.isArray(rows) ? rows : []
  return (
    <div className="rounded-2xl overflow-hidden glass overflow-x-auto">
      <table className="w-full text-sm min-w-[420px]">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-[var(--color-muted)] border-b border-white/5">
            <th className="text-left font-medium py-2.5 px-3">#</th>
            <th className="text-left font-medium py-2.5 px-3">Team</th>
            <th className="text-center font-medium py-2.5 px-2">P</th>
            <th className="text-center font-medium py-2.5 px-2">W</th>
            <th className="text-center font-medium py-2.5 px-2">D</th>
            <th className="text-center font-medium py-2.5 px-2">L</th>
            <th className="text-center font-medium py-2.5 px-2">GD</th>
            <th className="text-center font-medium py-2.5 px-3">Pts</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => {
            const gf = Number(r?.gf ?? 0)
            const ga = Number(r?.ga ?? 0)
            const gd = gf - ga
            return (
              <tr key={r?.teamId ?? r?.name ?? i} className="border-b border-white/[0.03] last:border-0">
                <td className="py-2.5 px-3 font-mono text-[var(--color-muted)]">{i + 1}</td>
                <td className="py-2.5 px-3 font-medium truncate">{r?.name ?? '—'}</td>
                <td className="py-2.5 px-2 text-center font-mono">{r?.played ?? 0}</td>
                <td className="py-2.5 px-2 text-center font-mono">{r?.wins ?? 0}</td>
                <td className="py-2.5 px-2 text-center font-mono">{r?.draws ?? 0}</td>
                <td className="py-2.5 px-2 text-center font-mono">{r?.losses ?? 0}</td>
                <td
                  className="py-2.5 px-2 text-center font-mono"
                  style={{
                    color: gd > 0 ? 'var(--color-emerald)' : gd < 0 ? 'var(--color-red)' : 'var(--color-muted)',
                  }}
                >
                  {gd > 0 ? `+${gd}` : gd}
                </td>
                <td className="py-2.5 px-3 text-center font-mono font-bold">{r?.pts ?? 0}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
