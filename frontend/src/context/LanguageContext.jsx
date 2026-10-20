import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react'
import { LANGUAGES, DEFAULT_LANGUAGE, dirForLanguage, translate } from '@/i18n'
import { langFromPathname, stripLangPrefix, withLangPrefix } from '@/utils/seo'

const LanguageContext = createContext(null)
const STORAGE_KEY = 'fotility-language'

/**
 * The language now lives in the URL so each language has its own indexable
 * address: Persian at /…, English at /en/… (see utils/seo.js). Switching
 * language navigates to the sibling URL of the current page.
 */
function initialLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE
  return langFromPathname(window.location.pathname)
}

export function LanguageProvider({ children }) {
  const [language] = useState(initialLanguage)
  const dir = dirForLanguage(language)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = dir
  }, [language, dir])

  const setLanguage = useCallback((next) => {
    if (next === language || !LANGUAGES.some((l) => l.code === next)) return
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage may be disabled; the URL switch below still works.
    }
    const { pathname, search, hash } = window.location
    window.location.assign(withLangPrefix(stripLangPrefix(pathname), next) + search + hash)
  }, [language])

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
