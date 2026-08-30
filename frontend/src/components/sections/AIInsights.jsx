import GlassCard from '@/components/ui/GlassCard'
import { Sparkles } from 'lucide-react'
import { sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'
import { getLocalizedName } from '@/utils/getLocalizedName'

const clampPercent = (n) => Math.max(0, Math.min(100, n))

export default function AIInsights({ match }) {
  const { language, t } = useLanguage()
  // Only render if we have real prediction data from the backend
  if (!match?.prediction) return null
  const home = clampPercent(sanitizeNumber(match.prediction.home, 33))
  const draw = clampPercent(sanitizeNumber(match.prediction.draw, 34))
  const away = clampPercent(sanitizeNumber(match.prediction.away, 33))
  const homeLabel = match?.home?.short ?? getLocalizedName(match?.home, language) ?? 'Home'
  const awayLabel = match?.away?.short ?? getLocalizedName(match?.away, language) ?? 'Away'
  return (
    <section className="mb-8">
      <GlassCard tilt={false} className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4" style={{ color: 'var(--color-cyan)' }} />
          <h2 className="font-display text-base font-semibold">{t('match.aiInsight')}</h2>
        </div>
        <div className="mt-4 flex items-center gap-1.5 h-2 rounded-full overflow-hidden bg-white/5">
          <div className="h-full" style={{ width: `${home}%`, background: 'var(--color-emerald)' }} />
          <div className="h-full" style={{ width: `${draw}%`, background: 'var(--color-muted-dim)' }} />
          <div className="h-full" style={{ width: `${away}%`, background: 'var(--color-electric)' }} />
        </div>
        <div className="flex justify-between mt-2 text-[11px] font-mono text-[var(--color-muted)]">
          <span>{homeLabel} {t('match.win')} {home}%</span>
          <span>{t('common.draw')} {draw}%</span>
          <span>{awayLabel} {t('match.win')} {away}%</span>
        </div>
      </GlassCard>
    </section>
  )
}