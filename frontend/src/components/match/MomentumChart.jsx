import { motion } from 'framer-motion'
import { sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'

export default function MomentumChart({ data, homeShort, awayShort }) {
  const { t } = useLanguage()
  const arr = Array.isArray(data) ? data.map((v) => sanitizeNumber(v)) : []
  if (!arr.length) {
    return (
      <p className="text-sm text-[var(--color-muted)] text-center py-6">{t('momentum.noMomentumData', 'No momentum data.')}</p>
    )
  }
  const max = Math.max(...arr.map((v) => Math.abs(v)), 1)
  const width = 100 / arr.length

  return (
    <div>
      <div className="flex justify-between text-[11px] font-mono text-[var(--color-muted)] mb-2">
        <span style={{ color: 'var(--color-emerald)' }}>{homeShort}</span>
        <span>{t('momentum.label', 'Momentum')}</span>
        <span style={{ color: 'var(--color-electric)' }}>{awayShort}</span>
      </div>
      <div className="relative h-24 flex items-center">
        <div className="absolute left-0 right-0 top-1/2 h-px bg-white/10" />
        <div className="flex items-center w-full h-full gap-[2px]">
          {arr.map((v, i) => {
            const h = (Math.abs(v) / max) * 48
            const positive = v >= 0
            return (
              <motion.div
                key={i}
                animate={{ height: `${h}%` }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                style={{
                  width: `${width}%`,
                  background: positive ? 'var(--color-emerald)' : 'var(--color-electric)',
                  alignSelf: positive ? 'flex-end' : 'flex-start',
                  opacity: 0.85,
                }}
                className="rounded-sm"
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
