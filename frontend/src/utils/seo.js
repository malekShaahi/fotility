/**
 * SEO helpers shared by RouteSeo and useDocumentMeta.
 *
 * URL scheme (one URL per language so each can rank on its own):
 *   Persian (default)  https://fotility.ir/live
 *   English            https://fotility.ir/en/live
 */
export const SITE_ORIGIN = (
  import.meta.env.VITE_SITE_ORIGIN || 'https://fotility.ir'
).replace(/\/$/, '')
export const EN_PREFIX = '/en'

export function langFromPathname(pathname = '/') {
  return pathname === EN_PREFIX || pathname.startsWith(`${EN_PREFIX}/`) ? 'en' : 'fa'
}

export function stripLangPrefix(pathname = '/') {
  if (langFromPathname(pathname) !== 'en') return pathname || '/'
  return pathname.slice(EN_PREFIX.length) || '/'
}

/** appPath is the router path WITHOUT the language prefix (e.g. "/live"). */
export function withLangPrefix(appPath, lang) {
  const p = appPath || '/'
  if (lang !== 'en') return p
  return p === '/' ? `${EN_PREFIX}/` : `${EN_PREFIX}${p}`
}

export function absoluteUrl(appPath, lang) {
  return SITE_ORIGIN + withLangPrefix(appPath, lang)
}

function upsert(selector, create, set) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  set(el)
}

function setMeta(attr, key, content) {
  if (content == null) return
  upsert(
    `meta[${attr}="${key}"]`,
    () => {
      const m = document.createElement('meta')
      m.setAttribute(attr, key)
      return m
    },
    (m) => m.setAttribute('content', content),
  )
}

function setLink(rel, href, extra = {}) {
  const sel = `link[rel="${rel}"]` + Object.entries(extra).map(([k, v]) => `[${k}="${v}"]`).join('')
  upsert(
    sel,
    () => {
      const l = document.createElement('link')
      l.setAttribute('rel', rel)
      Object.entries(extra).forEach(([k, v]) => l.setAttribute(k, v))
      return l
    },
    (l) => l.setAttribute('href', href),
  )
}

/**
 * Applies every head tag for the current page in one go.
 * Any field left undefined keeps whatever is already in <head>.
 */
export function applyHead({ title, description, appPath, lang, noindex, ogLocale, siteName }) {
  if (title) {
    document.title = title
    setMeta('property', 'og:title', title)
    setMeta('name', 'twitter:title', title)
  }
  if (description) {
    setMeta('name', 'description', description)
    setMeta('property', 'og:description', description)
    setMeta('name', 'twitter:description', description)
  }
  if (appPath != null && lang) {
    const canonical = absoluteUrl(appPath, lang)
    setLink('canonical', canonical)
    setMeta('property', 'og:url', canonical)
    setLink('alternate', absoluteUrl(appPath, 'fa'), { hreflang: 'fa' })
    setLink('alternate', absoluteUrl(appPath, 'en'), { hreflang: 'en' })
    setLink('alternate', absoluteUrl(appPath, 'fa'), { hreflang: 'x-default' })
  }
  if (ogLocale) {
    setMeta('property', 'og:locale', ogLocale)
    setMeta('property', 'og:locale:alternate', ogLocale === 'fa_IR' ? 'en_US' : 'fa_IR')
  }
  if (siteName) setMeta('property', 'og:site_name', siteName)
  if (noindex != null) {
    setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large')
  }
}
