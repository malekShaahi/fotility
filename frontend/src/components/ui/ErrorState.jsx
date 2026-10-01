import { CircleAlert, RefreshCw } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import { useLanguage } from '@/context/LanguageContext'

/**
 * One consistent "something went wrong" block with a way forward.
 * A dead-end error ("Could not load") is one of the biggest reasons
 * non-technical people give up — always offer Try again.
 */
export default function ErrorState({ title, message, onRetry, children, className = '' }) {
  const { t } = useLanguage()
  return (
    <GlassCard tilt={false} className={`p-8 text-center sm:p-10 ${className}`}>
      <div
        className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl"
        style={{ background: 'var(--color-danger-a12)' }}
        aria-hidden="true"
      >
        <CircleAlert className="h-6 w-6 text-[var(--color-red)]" />
      </div>
      {title && <h2 className="font-display text-lg font-semibold">{title}</h2>}
      {message && <p className="mx-auto mt-1.5 max-w-sm text-sm text-[var(--color-muted)]">{message}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-emerald)] px-5 py-2.5 text-sm font-semibold text-[#06070A] transition hover:brightness-110 active:scale-[.98]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('errors.tryAgain')}
          </button>
        )}
        {children}
      </div>
    </GlassCard>
  )
}
