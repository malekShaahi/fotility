import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '@/context/LanguageContext'
import { applyHead } from '@/utils/seo'

/**
 * Overrides the page's <title> / description / Open Graph tags once a page
 * knows its real content (team name, match teams…). RouteSeo applies the
 * route-level defaults first; this hook refines them.
 *
 * @param {string} title
 * @param {string} [description]
 */
export default function useDocumentMeta(title, description) {
  const { language } = useLanguage()
  const { pathname } = useLocation()

  useEffect(() => {
    if (!title) return
    applyHead({ title, description, appPath: pathname, lang: language, noindex: false })
  }, [title, description, language, pathname])
}
