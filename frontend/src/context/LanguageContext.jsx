import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { LANGUAGES, DEFAULT_LANGUAGE, dirForLanguage, translate } from '@/i18n'

const LanguageContext = createContext(null)
const STORAGE_KEY = 'fotility-language'
const SUPPORTED = new Set(LANGUAGES.map((l) => l.code))

function getStoredLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (SUPPORTED.has(stored)) return stored
    return DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

/**
 * Mirrors the ThemeProvider pattern: a single persisted preference, applied
 * to <html> as a side effect, exposed via a hook. RTL/LTR follows the
 * language directly — no separate "direction" setting to keep in sync.
 */
export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getStoredLanguage)
  const dir = dirForLanguage(language)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = dir
    // Default SEO tags — pages that need a more specific title/description
    // (match, team, player…) can override them via useDocumentMeta.
    document.title = translate(language, 'seo.homeTitle')
    document.querySelector('meta[name="description"]')
      ?.setAttribute('content', translate(language, 'seo.homeDescription'))
    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // Private browsing or disabled storage should not prevent switching.
    }
  }, [language, dir])

  const setLanguage = useCallback((next) => {
    if (!SUPPORTED.has(next)) return
    setLanguageState(next)
  }, [])

  const t = useCallback((key, vars) => translate(language, key, vars), [language])

  const value = useMemo(() => ({
    language,
    dir,
    isRTL: dir === 'rtl',
    setLanguage,
    languages: LANGUAGES,
    t,
  }), [language, dir, setLanguage, t])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}
