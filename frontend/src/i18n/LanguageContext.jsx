import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { en, fa } from './translations';

/**
 * Resolve a dot-notation key against a nested object.
 * e.g. resolveKey(obj, 'header.greeting.morning') => obj.header.greeting.morning
 * Returns undefined when the key path does not exist.
 */
function resolveKey(obj, keyPath) {
  const keys = keyPath.split('.');
  let current = obj;
  for (const k of keys) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[k];
  }
  return current;
}

const translations = { en, fa };

const STORAGE_KEY = 'fotility-lang';

const SUPPORTED_LANGS = ['en', 'fa'];

const LanguageContext = createContext(null);

/**
 * Read the saved language from localStorage, falling back to 'en'.
 * Also guards against corrupted / unsupported values.
 */
function getInitialLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED_LANGS.includes(stored)) {
      return stored;
    }
  } catch {
    // localStorage may be unavailable (SSR, privacy mode, etc.)
  }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const isRTL = language === 'fa';
  const dir = isRTL ? 'rtl' : 'ltr';
  const locale = isRTL ? 'fa-IR' : 'en';

  // Translation function with dot-notation support and key fallback.
  // Supports simple interpolation: t('common.noResults', { query: 'Arsenal' })
  const t = useCallback(
    (key, params) => {
      let value = resolveKey(translations[language], key);

      if (value === undefined) {
        return key; // fallback: return the raw key
      }

      if (params && typeof value === 'string') {
        // Replace {{param}} placeholders with provided values
        Object.entries(params).forEach(([k, v]) => {
          value = value.replace(`{{${k}}}`, v);
        });
      }

      return value;
    },
    [language]
  );

  // Persist language change and update the document attributes.
  const setLanguage = useCallback((lang) => {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Silently ignore storage errors
    }
  }, []);

  // Keep document attributes in sync whenever the language changes.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const contextValue = useMemo(
    () => ({ language, setLanguage, isRTL, dir, t, locale }),
    [language, setLanguage, isRTL, dir, t, locale]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * Hook to consume the language context.
 *
 * @returns {{
 *   language: 'en' | 'fa',
 *   setLanguage: (lang: 'en' | 'fa') => void,
 *   isRTL: boolean,
 *   dir: 'ltr' | 'rtl',
 *   t: (key: string, params?: Record<string, string>) => string,
 *   locale: 'en' | 'fa-IR',
 * }}
 */
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a <LanguageProvider>');
  }
  return ctx;
}

export default LanguageContext;
