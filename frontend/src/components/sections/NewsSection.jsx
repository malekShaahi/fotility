import GlassCard from '@/components/ui/GlassCard'
import SectionHeader from '@/components/ui/SectionHeader'

export default function NewsSection({ news }) {
  const list = Array.isArray(news) ? news : []
  return (
    <section className="mb-8">
      <SectionHeader title="News" />
      {list.length ? (
        <div className="space-y-3">
          {list.map((n) => (
            <GlassCard key={n?.id} tilt={false} className="p-4 cursor-pointer flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl shrink-0"
                style={{ background: 'linear-gradient(135deg, rgba(18,226,154,0.16), rgba(139,92,246,0.16))' }}
              />
              <div className="min-w-0">
                {n?.tag && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-emerald)]">{n.tag}</span>
                )}
                <p className="text-sm font-medium leading-snug mt-1 line-clamp-2">{n?.title ?? ''}</p>
                {n?.time && (
                  <span className="text-[11px] text-[var(--color-muted)] mt-1 block">{n.time}</span>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl px-4 py-6 text-center text-sm text-[var(--color-muted)]"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          No news right now.
        </div>
      )}
    </section>
  )
}
