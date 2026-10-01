import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

export default function SectionHeader({ title, to, count, pulse = false }) {
  const { t } = useLanguage()
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        {pulse && (
          <span className="w-1.5 h-1.5 rounded-full animate-pulse-ring" style={{ background: 'var(--color-red)' }} />
        )}
        {typeof count === 'number' && (
          <span className="text-xs font-mono text-[var(--color-muted)]">{count}</span>
        )}
      </div>
      {to && (
        <Link to={to} className="flex min-h-9 items-center gap-0.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-emerald)] transition-colors">
          {t('common.viewAll')} <ChevronRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  )
}
