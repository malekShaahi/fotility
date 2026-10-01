import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="mx-auto max-w-md py-4">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-display text-xl font-bold text-[var(--color-emerald)]">
        <img src="/favicon.webp" alt="" className="h-8 w-8 rounded-[9px] object-contain" />
        Fotility
      </Link>
      <div className="mt-4 rounded-3xl glass p-6 sm:p-8">
        <h1 className="large-title">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-muted)]">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}

/**
 * Labelled input. Improvements over the old one:
 *  - real <label for> association and big (48px) touch target
 *  - password fields get a show/hide toggle (typos in hidden passwords are the
 *    #1 sign-up failure on phones)
 *  - optional hint (what to type) and inline error/success message
 */
export function Field({ label, hint, error, success, type = 'text', dir, className = '', ...props }) {
  const { t } = useLanguage()
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [hint && `${id}-hint`, (error || success) && `${id}-msg`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`mt-4 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--color-white)]">{label}</label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          dir={dir}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
          className={`min-h-12 w-full rounded-xl border bg-white/5 px-3.5 py-3 text-[var(--color-white)] outline-none transition-colors placeholder:text-[var(--color-muted-dim)] focus:border-[var(--color-emerald)] ${error ? 'border-red-400/60' : 'border-white/10'} ${isPassword ? 'pe-12' : ''}`}
          style={dir === 'ltr' ? { textAlign: 'left', direction: 'ltr' } : undefined}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? t('login.hidePassword') : t('login.showPassword')}
            aria-pressed={visible}
            className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-e-xl text-[var(--color-muted)] transition hover:text-[var(--color-white)]"
          >
            {visible ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-[var(--color-muted)]">{hint}</p>}
      {(error || success) && (
        <p id={`${id}-msg`} className={`mt-1.5 text-xs ${error ? 'text-[var(--color-red)]' : 'text-[var(--color-emerald)]'}`}>{error || success}</p>
      )}
    </div>
  )
}

export function Submit({ children, disabled }) {
  return (
    <button
      disabled={disabled}
      className="mt-6 min-h-12 w-full rounded-full bg-[var(--color-emerald)] px-4 py-3 text-sm font-semibold text-[#06070A] transition hover:brightness-110 active:scale-[.99] disabled:opacity-60"
    >
      {children}
    </button>
  )
}

export function Notice({ error, success }) {
  if (!error && !success) return null
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={`mt-4 rounded-xl p-3 text-sm leading-relaxed ${error ? 'bg-red-500/10 text-[var(--color-red)]' : 'bg-emerald-500/10 text-[var(--color-emerald)]'}`}
    >
      {error || success}
    </p>
  )
}
