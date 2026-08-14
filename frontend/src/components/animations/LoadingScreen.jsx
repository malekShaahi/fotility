import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SoccerBall } from '@/components/ui/icons'

export default function LoadingScreen({ onDone }) {
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const start = performance.now()
    const total = 1400
    let raf
    function tick(now) {
      const t = Math.min(1, (now - start) / total)
      setProgress(Math.round(t * 100))
      if (t < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        setTimeout(() => setVisible(false), 220)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <AnimatePresence onExitComplete={onDone}>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--color-void)]"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(45% 35% at 50% 40%, var(--color-primary-a14), transparent 65%)',
            }}
          />

          <motion.div
            className="relative rounded-full flex items-center justify-center"
            style={{
              width: 76,
              height: 76,
              border: '1.5px solid var(--color-primary-a40)',
              boxShadow: '0 0 40px var(--color-primary-a25)',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          >
            <SoccerBall className="w-9 h-9" style={{ color: 'var(--color-emerald)' }} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-6 font-display text-xl font-semibold tracking-tight"
          >
            Futbol
          </motion.div>

          <div className="mt-6 w-40 h-[3px] rounded-full bg-white/5 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, var(--color-emerald), var(--color-cyan))', width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 font-mono text-[11px] text-[var(--color-muted)]">{progress}%</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
