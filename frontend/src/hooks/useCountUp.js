import { useEffect, useRef, useState } from 'react'

/** Animates a number from 0 (or previous value) up to `value` over `duration` ms. */
export function useCountUp(value, duration = 900) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)
  const raf = useRef(null)

  useEffect(() => {
    const from = prev.current
    const to = value
    const start = performance.now()

    function tick(now) {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(from + (to - from) * eased)
      if (t < 1) {
        raf.current = requestAnimationFrame(tick)
      } else {
        prev.current = to
      }
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return display
}
