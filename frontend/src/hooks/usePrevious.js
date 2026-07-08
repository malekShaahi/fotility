import { useEffect, useRef } from 'react'

/** Returns the value from the previous render (undefined on first render). */
export function usePrevious(value) {
  const ref = useRef(undefined)
  useEffect(() => {
    ref.current = value
  }, [value])
  return ref.current
}
