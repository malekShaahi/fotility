import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from '@/services/api'

const CustomThemeContext = createContext(null)

/**
 * Mapping from backend theme color keys to CSS custom properties.
 * We map onto the existing design-system variables so the entire UI picks
 * up the custom theme instantly without touching individual components.
 */
const COLOR_MAP = {
  background: '--color-void',
  surface: '--color-surface',
  surface2: '--color-surface-2',
  elevated: '--color-elevated',
  border: '--color-border',
  primary: '--color-emerald',
  secondary: '--color-electric',
  accent: '--color-violet',
  highlight: '--color-cyan',
  danger: '--color-red',
  warning: '--color-amber',
}

/**
 * Opacity levels for which we generate alpha CSS variables.
 * Keys match the suffix used in CSS (e.g. a12 → 0.12 opacity).
 */
const ALPHA_LEVELS = [0.04, 0.08, 0.10, 0.12, 0.13, 0.14, 0.15, 0.16, 0.17, 0.18, 0.20, 0.22, 0.25, 0.28, 0.30, 0.32, 0.34, 0.35, 0.36, 0.40, 0.45, 0.50, 0.55]

/**
 * Which alpha levels are actually defined in the CSS for each color channel.
 * This avoids setting unused CSS variables.
 */
const PRIMARY_ALPHAS = new Set([0.04, 0.08, 0.10, 0.12, 0.13, 0.14, 0.15, 0.16, 0.17, 0.18, 0.20, 0.22, 0.25, 0.28, 0.30, 0.32, 0.35, 0.36, 0.40, 0.45, 0.50, 0.55])
const SECONDARY_ALPHAS = new Set([0.10, 0.13, 0.14, 0.18, 0.20, 0.24, 0.25, 0.28])
const ACCENT_ALPHAS = new Set([0.08, 0.10, 0.12, 0.16, 0.18, 0.34, 0.40])
const DANGER_ALPHAS = new Set([0.12, 0.15, 0.18, 0.25, 0.55])

/** Convert hex (#RRGGBB) to {r, g, b} */
function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return null
  const num = parseInt(clean, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

/** Format opacity for CSS variable name: 0.12 → 'a12', 0.04 → 'a4' */
function alphaSuffix(opacity) {
  return `a${String(Math.round(opacity * 100)).padStart(opacity < 0.1 ? 1 : 2, '0')}`
}

/**
 * Generate and apply alpha CSS variables for a given base hex color.
 * @param {string} hex - The base color in #RRGGBB format
 * @param {string} prefix - CSS variable prefix (e.g. '--color-primary')
 * @param {Set<number>} allowedAlphas - Which alpha levels to generate
 */
function applyAlphaVars(root, hex, prefix, allowedAlphas) {
  const rgb = hexToRgb(hex)
  if (!rgb) return
  allowedAlphas.forEach((opacity) => {
    const suffix = alphaSuffix(opacity)
    root.style.setProperty(`${prefix}-${suffix}`, `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity})`)
  })
}

/**
 * Remove alpha CSS variables for a given prefix.
 */
function clearAlphaVars(root, prefix, allowedAlphas) {
  allowedAlphas.forEach((opacity) => {
    const suffix = alphaSuffix(opacity)
    root.style.removeProperty(`${prefix}-${suffix}`)
  })
}

/**
 * Safely apply a custom theme object to :root CSS custom properties.
 * Only overwrites properties that have a non-empty value in the theme.
 * Also dynamically computes alpha variants for primary, secondary, accent, danger.
 */
function applyCustomThemeToDOM(theme) {
  const root = document.documentElement
  if (!theme || typeof theme !== 'object') return

  // Apply solid color variables
  Object.entries(COLOR_MAP).forEach(([themeKey, cssVar]) => {
    const value = theme[themeKey]
    if (value && typeof value === 'string' && value.trim()) {
      root.style.setProperty(cssVar, value.trim())
    }
  })

  // Dynamically compute and apply alpha variants
  if (theme.primary) applyAlphaVars(root, theme.primary, '--color-primary', PRIMARY_ALPHAS)
  if (theme.secondary) applyAlphaVars(root, theme.secondary, '--color-secondary', SECONDARY_ALPHAS)
  if (theme.accent) applyAlphaVars(root, theme.accent, '--color-accent', ACCENT_ALPHAS)
  if (theme.danger) applyAlphaVars(root, theme.danger, '--color-danger', DANGER_ALPHAS)

  // Also apply the meta theme-color
  if (theme.background) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.background)
  }
}

/**
 * Remove custom theme overrides so the built-in light/dark CSS takes over.
 */
function clearCustomThemeFromDOM() {
  const root = document.documentElement
  Object.values(COLOR_MAP).forEach((cssVar) => {
    root.style.removeProperty(cssVar)
  })
  // Clear alpha variants
  PRIMARY_ALPHAS.forEach((o) => root.style.removeProperty(`--color-primary-${alphaSuffix(o)}`))
  SECONDARY_ALPHAS.forEach((o) => root.style.removeProperty(`--color-secondary-${alphaSuffix(o)}`))
  ACCENT_ALPHAS.forEach((o) => root.style.removeProperty(`--color-accent-${alphaSuffix(o)}`))
  DANGER_ALPHAS.forEach((o) => root.style.removeProperty(`--color-danger-${alphaSuffix(o)}`))
}

/**
 * Extract the theme object from the /me response.
 * The API nests it under `theme` on the user object.
 */
function extractThemeFromUser(user) {
  if (!user || typeof user !== 'object') return null
  const t = user.theme
  if (!t || typeof t !== 'object' || !t.themeName) return null
  if (!t.background && !t.primary) return null
  return t
}

export function CustomThemeProvider({ children }) {
  const [customTheme, setCustomTheme] = useState(null)
  const [activeThemeName, setActiveThemeName] = useState(null)
  const initialized = useRef(false)

  /** Apply a full theme object and cache it */
  const applyTheme = useCallback((theme) => {
    // No active custom theme: keep the application's built-in light/dark theme.
    // Do not remove CSS variables because the default theme owns those values.
    if (!theme) {
      setCustomTheme(null)
      setActiveThemeName(null)
      return
    }
    applyCustomThemeToDOM(theme)
    setCustomTheme(theme)
    setActiveThemeName(theme.themeName)
  }, [])

  /** Load and apply theme from user data (called after login / refresh) */
  const loadFromUser = useCallback((user) => {
    const theme = extractThemeFromUser(user)
    applyTheme(theme)
    return theme
  }, [applyTheme])

  /** Clear the custom theme (e.g. on logout) */
  const clearTheme = useCallback(() => {
    // Explicit logout cleanup: remove only custom theme overrides.
    clearCustomThemeFromDOM()
    setCustomTheme(null)
    setActiveThemeName(null)
  }, [])

  /** Activate a theme by name — calls the API then refreshes from /me */
  const activateTheme = useCallback(async (themeName) => {
    await api.activateTheme(themeName)
    const meData = await api.me()
    const user = meData?.user || meData?.data?.user || meData?.data || meData
    return extractThemeFromUser(user)
  }, [])

  /** Remove active theme — calls DELETE /user/theme/remove and reverts to default */
  const removeActiveTheme = useCallback(async () => {
    await api.removeActiveTheme()
    clearCustomThemeFromDOM()
    setCustomTheme(null)
    setActiveThemeName(null)
  }, [])

  useEffect(() => { initialized.current = true }, [])

  const value = {
    customTheme,
    activeThemeName,
    applyTheme,
    loadFromUser,
    clearTheme,
    activateTheme,
    removeActiveTheme,
  }

  return <CustomThemeContext.Provider value={value}>{children}</CustomThemeContext.Provider>
}

export function useCustomTheme() {
  const ctx = useContext(CustomThemeContext)
  if (!ctx) throw new Error('useCustomTheme must be used within CustomThemeProvider')
  return ctx
}
