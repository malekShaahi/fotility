import { motion } from 'framer-motion'
import { FiArrowUpRight, FiRepeat, FiPause } from 'react-icons/fi'
import { GiGoalKeeper, GiSoccerBall, GiCornerFlag } from 'react-icons/gi'
import { BsSquareFill } from 'react-icons/bs'

const ICONS = {
  'shot-off': { icon: FiArrowUpRight, color: 'var(--color-muted)' },
  'shot-saved': { icon: GiGoalKeeper, color: 'var(--color-electric)' },
  yellow: { icon: BsSquareFill, color: 'var(--color-amber)' },
  red: { icon: BsSquareFill, color: 'var(--color-red)' },
  corner: { icon: GiCornerFlag, color: 'var(--color-muted)' },
  sub: { icon: FiRepeat, color: 'var(--color-cyan)' },
  half: { icon: FiPause, color: 'var(--color-muted)' },
  live: { icon: GiSoccerBall, color: 'var(--color-emerald)' },
  goal: { icon: GiSoccerBall, color: 'var(--color-emerald)' },
}

export default function Timeline({ events, homeName }) {
  const list = Array.isArray(events) ? events : []
  if (!list.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-[var(--color-muted)]">
        <div className="w-10 h-10 rounded-full flex items-center justify-center mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
          <span className="text-lg">⏱️</span>
        </div>
        <p className="text-sm">No events yet.</p>
      </div>
    )
  }
  return (
    <div className="relative pl-6">
      <div className="absolute left-[9px] top-1 bottom-1 w-px bg-white/10" />
      <div className="space-y-4">
        {[...list].reverse().map((e, i) => {
          const meta = ICONS[e?.type] || ICONS.corner
          const Icon = meta.icon
          const isHome = e?.team === 'home'
          return (
            <motion.div
              key={`${e?.minute ?? i}-${e?.player ?? i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.5) }}
              className="relative flex items-start gap-3"
            >
              <span
                className="absolute -left-6 top-0.5 w-[18px] h-[18px] rounded-full flex items-center justify-center"
                style={{ background: 'var(--color-surface-2)', border: `1px solid ${meta.color}55` }}
              >
                <Icon className="w-[10px] h-[10px]" style={{ color: meta.color }} />
              </span>
              <span className="font-mono text-xs w-9 shrink-0 pt-0.5" style={{ color: meta.color }}>
                {e?.minute ?? ''}'
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-snug">
                  {e?.player && <span className="font-medium">{e.player}</span>}
                  {e?.player && ' — '}
                  {e?.text ?? ''}
                </p>
                {e?.team && (
                  <span className="text-[10px] text-[var(--color-muted)]">
                    {isHome ? (homeName || 'Home') : 'Away'}
                  </span>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}