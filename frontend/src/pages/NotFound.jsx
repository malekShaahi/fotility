import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

export default function NotFound() {
  const { t } = useLanguage()
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/5 text-[var(--color-muted)]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="large-title mt-4">{t('notFoundPage.title')}</h1>
      <p className="mt-2 text-sm text-[var(--color-muted)]">{t('notFoundPage.body')}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-emerald)] px-5 text-sm font-semibold text-[#06070A]">{t('notFoundPage.home')}</Link>
        <Link to="/search" className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-5 text-sm font-semibold hover:bg-white/5">{t('notFoundPage.search')}</Link>
      </div>
    </div>
  )
}
