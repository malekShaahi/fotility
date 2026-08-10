import { createContext, useCallback, useContext, useRef, useState } from 'react'

const LevelUpContext = createContext(null)

/**
 * Global context for triggering the level-up celebration animation.
 *
 * Any part of the app can call `showLevelUp({ level, xp })` — the overlay
 * is rendered once near the root (inside main.jsx) and controlled here.
 */
export function LevelUpProvider({ children }) {
  const [event, setEvent] = useState(null)
  const dismissTimer = useRef(null)

  const showLevelUp = useCallback(({ level, xp }) => {
    // Clear any existing timer so rapid level-ups don't fight each other.
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setEvent({ level, xp, key: Date.now() })
    dismissTimer.current = setTimeout(() => setEvent(null), 3500)
  }, [])

  const dismiss = useCallback(() => {
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setEvent(null)
  }, [])

  return (
    <LevelUpContext.Provider value={{ event, showLevelUp, dismiss }}>
      {children}
    </LevelUpContext.Provider>
  )
}

export const useLevelUp = () => useContext(LevelUpContext)
export default LevelUpContext
