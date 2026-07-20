import { motion } from 'framer-motion'
import {
  FiRepeat, FiPause, FiMonitor, FiActivity, FiFlag,
  FiTarget, FiZap, FiClock, FiArrowDownLeft, FiArrowUpRight
} from 'react-icons/fi'
import { GiSoccerBall } from 'react-icons/gi'
import { BsSquareFill } from 'react-icons/bs'

const ICONS = {
  goal:          { icon: GiSoccerBall,  color: 'var(--color-emerald)' },
  'own-goal':    { icon: GiSoccerBall,  color: 'var(--color-red)',    badge: 'OG' },
  'penalty-goal':{ icon: GiSoccerBall,  color: 'var(--color-emerald)', badge: 'P' },
  yellow:        { icon: BsSquareFill,  color: 'var(--color-amber)' },
  red:           { icon: BsSquareFill,  color: 'var(--color-red)' },
  sub:           { icon: FiRepeat,      color: 'var(--color-cyan)' },
  half:          { icon: FiPause,       color: 'var(--color-muted)' },
  'full-time':   { icon: FiFlag,        color: 'var(--color-white)' },
  'extra-time':  { icon: FiClock,       color: 'var(--color-violet)' },
  shootout:      { icon: FiTarget,      color: 'var(--color-amber)' },
  'penalty-miss':{ icon: FiTarget,      color: 'var(--color-red)',    badge: 'PM' },
  var:           { icon: FiMonitor,     color: 'var(--color-violet)' },
  injury:        { icon: FiActivity,    color: 'var(--color-amber)' },
  period:        { icon: FiClock,       color: 'var(--color-muted)' },
  other:         { icon: FiZap,         color: 'var(--color-muted)' },
}

export default function Timeline({ events, homeName }) {
  const list = Array.isArray(events) ? events : []
  if (!list.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-[var(--color-muted)]">
        <div className="w-10 h-10 rounded-full flex items-center justify-center mb-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
          <FiClock className="w-5 h-5" />
        </div>
        <p className="text-sm">No events yet.</p>
      </div>
    )
  }

  // Period events (half, full-time, etc.) render differently — centered, no player
  const isPeriodEvent = (type) => ['half', 'full-time', 'extra-time', 'shootout', 'period'].includes(type)

  return (
    <div className="relative pl-7">
      <div className="absolute left-[10px] top-1 bottom-1 w-px bg-white/10" />
      <div className="space-y-3">
        {[...list].reverse().map((e, i) => {
          const meta = ICONS[e?.type] || ICONS.other
          const Icon = meta.icon
          const isHome = e?.team === 'home'
          const isPeriod = isPeriodEvent(e?.type)
          const isSub = e?.type === 'sub'

          return (
            <motion.div
              key={`${e?.sortMinute ?? i}-${e?.player ?? ''}-${e?.type ?? i}-${i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.5) }}
              className="relative flex items-start gap-3"
            >
              {/* Timeline node */}
              <span
                className="absolute -left-7 top-0.5 w-[20px] h-[20px] rounded-full flex items-center justify-center"
                style={{ background: 'var(--color-surface-2)', border: `1.5px solid color-mix(in srgb, ${meta.color} 33%, transparent)` }}
              >
                <Icon className="w-[10px] h-[10px]" style={{ color: meta.color }} />
              </span>

              <div className="min-w-0 flex-1">
                {/* Minute line */}
                <div className="flex items-center gap-2 mb-0.5">
                  <span
                    className="font-mono text-xs shrink-0 tabular-nums"
                    style={{ color: meta.color }}
                  >
                    {e?.minute ?? ''}
                  </span>
                  {meta.badge && (
                    <span
                      className="text-[9px] font-bold px-1.5 py-px rounded"
                      style={{
                        background: `color-mix(in srgb, ${meta.color} 13%, transparent)`,
                        color: meta.color,
                        border: `1px solid color-mix(in srgb, ${meta.color} 27%, transparent)`,
                      }}
                    >
                      {meta.badge}
                    </span>
                  )}
                  {isPeriod && (
                    <span className="text-[11px] font-semibold" style={{ color: meta.color }}>
                      {e?.text ?? ''}
                    </span>
                  )}
                </div>

                {/* Content */}
                {!isPeriod && (
                  <div>
                    {/* Substitution rendering: show player out → player in */}
                    {isSub ? (
                      <div className="space-y-0.5">
                        {/* Player out */}
                        {e?.player && (
                          <p className="text-sm leading-snug flex items-center gap-1.5">
                            <FiArrowDownLeft className="w-3 h-3 text-[var(--color-red)] shrink-0" />
                            <span className="text-[var(--color-muted)]">{e.player}</span>
                          </p>
                        )}
                        {/* Player in */}
                        {e?.playerIn && (
                          <p className="text-sm leading-snug flex items-center gap-1.5">
                            <FiArrowUpRight className="w-3 h-3 text-[var(--color-emerald)] shrink-0" />
                            <span className="font-medium">{e.playerIn}</span>
                          </p>
                        )}
                        {!e?.player && !e?.playerIn && (
                          <p className="text-sm text-[var(--color-muted-dim)] italic">Substitution</p>
                        )}
                        {e?.team && (
                          <span className="text-[10px] text-[var(--color-muted-dim)] mt-0.5 block">
                            {isHome ? (homeName || 'Home') : 'Away'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <>
                        <p className="text-sm leading-snug">
                          {e?.player ? (
                            <span className="font-medium">{e.player}</span>
                          ) : (
                            <span className="text-[var(--color-muted-dim)] italic">Unknown player</span>
                          )}
                        </p>
                        {e?.text && e?.text !== 'Goal' && e?.text !== 'Red Card' && e?.text !== 'Yellow Card' && (
                          <p className="text-[11px] text-[var(--color-muted)] mt-px">{e.text}</p>
                        )}
                        {e?.team && (
                          <span className="text-[10px] text-[var(--color-muted-dim)] mt-0.5 block">
                            {isHome ? (homeName || 'Home') : 'Away'}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}