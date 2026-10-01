import { motion } from 'framer-motion'
import { BarChart3, Sparkles } from 'lucide-react'
import { sanitizeNumber } from '@/utils/formatters'
import { useLanguage } from '@/context/LanguageContext'

export default function PredictionWidget({ prediction, homeShort, awayShort }) {
  const { t } = useLanguage()
  const raw = [
    Math.max(0, sanitizeNumber(prediction?.home, 0)),
    Math.max(0, sanitizeNumber(prediction?.draw, 0)),
    Math.max(0, sanitizeNumber(prediction?.away, 0)),
  ]
  const total = raw.reduce((sum, value) => sum + value, 0)
  const values = total > 0 ? raw.map((value) => (value / total) * 100) : [0, 0, 0]
  const [home, draw, away] = values
  const labels = [homeShort || t('prediction.home'), t('prediction.draw'), awayShort || t('prediction.away')]
  const winner = values.indexOf(Math.max(...values))
  const winnerLabel = labels[winner]

  return (
    <div className="overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] bg-white/[.025]">
      <div className="border-b border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--color-primary-a10)] text-[var(--color-emerald)]">
            <BarChart3 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t('prediction.matchPrediction')}</p>
            <p className="text-xs text-[var(--color-muted-dim)]">{t('prediction.estimatedProbability')}</p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {total > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-2">
              {values.map((value, i) => {
                const active = i === winner
                return (
                  <div
                    key={labels[i]}
                    className="rounded-xl border px-2.5 py-3 text-center transition"
                    style={{
                      borderColor: active ? 'var(--color-primary-a28)' : 'color-mix(in srgb, var(--color-white) 6%, transparent)',
                      background: active ? 'var(--color-primary-a08)' : 'color-mix(in srgb, var(--color-white) 2%, transparent)',
                    }}
                  >
                    <p className="truncate text-xs font-medium uppercase tracking-wide text-[var(--color-muted-dim)]">
                      {labels[i]}
                    </p>
                    <p className="mt-1 font-display text-xl font-bold tabular-nums">
                      {Math.round(value)}%
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="mt-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-white)_6%,transparent)]">
                {[
                  ['home', home, 'var(--color-emerald)'],
                  ['draw', draw, 'var(--color-muted-dim)'],
                  ['away', away, 'var(--color-electric)'],
                ].map(([key, value, color], index) => (
                  <motion.div
                    key={key}
                    initial={{ width: 0 }}
                    animate={{ width: `${value}%` }}
                    transition={{ duration: 0.45, delay: index * 0.05 }}
                    style={{ background: color }}
                    className="inline-block h-full"
                  />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-[var(--color-muted-dim)]">
                <span>{labels[0]}</span>
                <span>{labels[1]}</span>
                <span>{labels[2]}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--color-white)_8%,transparent)] bg-black/10 px-3 py-2.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--color-emerald)]" />
              <p className="text-xs text-[var(--color-muted)]">
                {t('prediction.highestProbability')} <span className="font-semibold text-[var(--color-white)]">{winnerLabel}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="py-5 text-center text-xs text-[var(--color-muted-dim)]">
            {t('prediction.notAvailable')}
          </div>
        )}
      </div>
    </div>
  )
}
