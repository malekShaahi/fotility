import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'
import { applyHead } from '@/utils/seo'

// Static routes → i18n keys under `seo.*`.
const STATIC = {
  '/': ['homeTitle', 'homeDescription'],
  '/live': ['liveTitle', 'liveDescription'],
  '/matches': ['matchesTitle', 'matchesDescription'],
  '/leagues': ['leaguesTitle', 'leaguesDescription'],
  '/search': ['searchTitle', 'searchDescription'],
}

// Pages whose real title/description is set by the page itself once its data loads.
const DYNAMIC = /^\/(team|player|match|leagues)\/[^/]+\/?$/

// Private / token / utility pages: never index.
const NOINDEX = /^\/(login|register|forgot-password|resend-email|verify-email|reset-password|profile|challenges|admin)(\/|$)/

/**
 * Route-level SEO: title, description, canonical, hreflang (fa/en/x-default),
 * Open Graph and robots meta. Mount once inside the Router.
 */
export default function RouteSeo() {
  const { pathname } = useLocation()
  const { language, t } = useLanguage()

  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
    const base = { appPath: path, lang: language, ogLocale: t('seo.ogLocale'), siteName: t('seo.siteName') }

    if (STATIC[path]) {
      const [tk, dk] = STATIC[path]
      applyHead({ ...base, title: t(`seo.${tk}`), description: t(`seo.${dk}`), noindex: false })
    } else if (DYNAMIC.test(path)) {
      // Fallback until the page sets its own (named) title.
      applyHead({ ...base, title: t('seo.homeTitle'), description: t('seo.homeDescription'), noindex: false })
    } else if (NOINDEX.test(path)) {
      applyHead({ ...base, title: t('seo.accountTitle'), description: t('seo.homeDescription'), noindex: true })
    } else {
      applyHead({ ...base, title: t('seo.homeTitle'), description: t('seo.homeDescription'), noindex: true })
    }
  }, [pathname, language, t])

  return null
}
