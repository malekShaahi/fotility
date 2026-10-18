import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { LANGUAGES, DEFAULT_LANGUAGE, dirForLanguage, translate } from '@/i18n'

const LanguageContext = createContext(null)
const STORAGE_KEY = 'fotility-language'
const SUPPORTED = new Set(LANGUAGES.map((l) => l.code))

// First launch (nothing stored yet): Persian device/browser → fa, anything else → en.
function detectDeviceLanguage() {
  if (typeof navigator === 'undefined') return DEFAULT_LANGUAGE
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
  return String(langs[0] || '').toLowerCase().startsWith('fa') ? 'fa' : 'en'
}

function getStoredLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (SUPPORTED.has(stored)) return stored
    return detectDeviceLanguage()
  } catch {
    return detectDeviceLanguage()
  }
}

/**
 * Mirrors the ThemeProvider pattern: a single persisted preference, applied
 * to <html> as a side effect, exposed via a hook. RTL/LTR follows the
 * language directly — no separate "direction" setting to keep in sync.
 *
 * PWA fix: listens to the `storage` event so language changes made in one
 * tab (or after a PWA navigation that re-serves the shell from cache) are
 * immediately reflected without a full reload. Also re-reads on
 * `visibilitychange` so returning to the PWA window after switching language
 * in another context never leaves the UI stuck on the old language.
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

  // PWA / cross-tab sync: re-read language from storage whenever another
  // context writes it (storage event) or the PWA regains focus after a
  // navigation that served a fresh shell from cache (visibilitychange).
  useEffect(() => {
    const sync = () => {
      const stored = getStoredLanguage()
      setLanguageState((current) => (stored !== current ? stored : current))
    }
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY || e.key === null) sync()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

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
