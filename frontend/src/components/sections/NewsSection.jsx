import { memo } from 'react'
import GlassCard from '@/components/ui/GlassCard'
import SectionHeader from '@/components/ui/SectionHeader'

const EMPTY_NEWS = []

function NewsSection({ news = EMPTY_NEWS }) {
  const list = Array.isArray(news) ? news : []
  return (
    <section className="mb-8">
      <SectionHeader title="News" />
      {list.length ? (
        <div className="space-y-3">
          {list.map((n) => (
            <GlassCard key={n?.id} tilt={false} className="p-4 flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--color-primary-a16), var(--color-accent-a16))' }}
              />
              <div className="min-w-0">
                {n?.tag && (
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-emerald)]">{n.tag}</span>
                )}
                <p className="text-sm font-medium leading-snug mt-1 line-clamp-2">{n?.title ?? ''}</p>
                {n?.time && (
                  <span className="text-xs text-[var(--color-muted)] mt-1 block">{n.time}</span>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl px-4 py-6 text-center text-sm text-[var(--color-muted)]"
          style={{ background: 'color-mix(in srgb, var(--color-white) 3%, transparent)', border: '1px solid color-mix(in srgb, var(--color-white) 7%, transparent)' }}
        >
          No news right now.
        </div>
      )}
    </section>
  )
}

export default memo(NewsSection)
