import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

/** iOS-style "‹ Back": returns to the previous screen, or to `fallback` if there is none. */
export default function BackButton({ fallback = '/', className = '' }) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  return (
    <button
      type="button"
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))}
      className={`-ms-2 inline-flex min-h-11 items-center gap-0.5 rounded-full px-2 text-[var(--color-emerald)] transition hover:bg-white/5 ${className}`}
    >
      <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
      <span className="text-[0.9375rem] font-medium">{t('common.back')}</span>
    </button>
  )
}
