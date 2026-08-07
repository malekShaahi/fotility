import { motion } from 'framer-motion'
import { sanitizeNumber } from '@/utils/formatters'

export default function PredictionWidget({ prediction, homeShort, awayShort }) {
  const home = Math.max(0, Math.min(100, sanitizeNumber(prediction?.home, 0)))
  const draw = Math.max(0, Math.min(100, sanitizeNumber(prediction?.draw, 0)))
  const away = Math.max(0, Math.min(100, sanitizeNumber(prediction?.away, 0)))

  return (
    <div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-white/5 mb-2">
        <motion.div initial={{ width: 0 }} animate={{ width: `${home}%` }} transition={{ duration: 0.3 }} style={{ background: 'var(--color-emerald)' }} />
        <motion.div initial={{ width: 0 }} animate={{ width: `${draw}%` }} transition={{ duration: 0.3, delay: 0.05 }} style={{ background: 'var(--color-muted-dim)' }} />
        <motion.div initial={{ width: 0 }} animate={{ width: `${away}%` }} transition={{ duration: 0.3, delay: 0.1 }} style={{ background: 'var(--color-electric)' }} />
      </div>
      <div className="flex justify-between text-xs font-mono">
        <span style={{ color: 'var(--color-emerald)' }}>{homeShort} {home}%</span>
        <span className="text-[var(--color-muted)]">Draw {draw}%</span>
        <span style={{ color: 'var(--color-electric)' }}>{awayShort} {away}%</span>
      </div>
    </div>
  )
}
