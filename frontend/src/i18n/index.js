import en from './en'
import fa from './fa'

// Add a new language by dropping a dictionary file in this folder (same
// shape as en.js) and registering it here — every consumer (LanguageContext,
// switcher, SEO tags) reads from this single source of truth.
export const dictionaries = { en, fa }

export const LANGUAGES = [
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'fa', label: 'فارسی', dir: 'rtl' },
]

export const DEFAULT_LANGUAGE = 'en'
export const RTL_LANGUAGES = new Set(['fa'])

export function dirForLanguage(lang) {
  return RTL_LANGUAGES.has(lang) ? 'rtl' : 'ltr'
}

function getPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj)
}

/**
 * Translate `key` ("area.key") for `lang`, falling back to English and then
 * to the key itself so a missing string never breaks rendering.
 */
export function translate(lang, key, vars) {
  const dict = dictionaries[lang] || dictionaries[DEFAULT_LANGUAGE]
  let str = getPath(dict, key)
  if (str == null) str = getPath(dictionaries[DEFAULT_LANGUAGE], key)
  if (str == null) return key
  if (vars) {
    Object.keys(vars).forEach((k) => {
      str = str.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), vars[k])
    })
  }
  return str
}
