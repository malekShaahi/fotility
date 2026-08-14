import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'fotility-theme'
const LEGACY_STORAGE_KEY = 'futbol-theme'
const MODES = new Set(['light', 'dark', 'system'])

function getStoredMode() {
  if (typeof window === 'undefined') return 'system'
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (MODES.has(stored)) return stored
    // Migrate the old key (futbol-theme) to the current brand.
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (MODES.has(legacy)) {
      window.localStorage.setItem(STORAGE_KEY, legacy)
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
      return legacy
    }
    return 'system'
  } catch {
    return 'system'
  }
}

function getSystemTheme() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}

/** Keeps the selected mode (light/dark/system) separate from the rendered theme. */
export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(getStoredMode)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)
  const theme = mode === 'system' ? systemTheme : mode

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const update = (event) => setSystemTheme(event.matches ? 'light' : 'dark')
    update(media)
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', theme === 'light')
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
    root.dataset.themeMode = mode
    root.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3f5f8' : '#06070A')
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // Private browsing or disabled storage should not prevent theme changes.
    }
  }, [mode, theme])

  const value = useMemo(() => ({
    theme, // resolved theme, retained for existing consumers
    mode,
    systemTheme,
    setTheme: setMode, // backwards-compatible alias; accepts light/dark/system
    setMode,
    toggleTheme: () => setMode((current) => {
      const resolved = current === 'system' ? getSystemTheme() : current
      return resolved === 'light' ? 'dark' : 'light'
    }),
  }), [mode, systemTheme, theme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
