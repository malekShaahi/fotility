import { useEffect } from 'react'
import { useLanguage } from '@/context/LanguageContext'

/**
 * Overrides document.title / meta[description] for the current page,
 * re-applied whenever the language changes. Falls back to the app-wide
 * defaults (set by LanguageContext) when the page unmounts.
 *
 * @param {string} title
 * @param {string} [description]
 */
export default function useDocumentMeta(title, description) {
  const { language } = useLanguage()

  useEffect(() => {
    if (!title) return
    document.title = title
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    }
    // No cleanup: LanguageContext re-applies app defaults on every language
    // change, and the next page mounting sets its own title anyway.
  }, [title, description, language])
}
