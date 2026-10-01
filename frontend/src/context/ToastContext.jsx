import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

const ToastContext = createContext(null)

const ICONS = { success: CheckCircle2, error: CircleAlert, info: Info }
const TONES = {
  success: 'var(--color-emerald)',
  error: 'var(--color-red)',
  info: 'var(--color-electric)',
}

/**
 * Tiny toast system: every action a person takes should get visible feedback
 * ("Prediction saved", "You're now following Arsenal", "Couldn't update").
 * Rendered in an aria-live region so screen readers announce them too.
 */
export function ToastProvider({ children }) {
  const { t } = useLanguage()
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback((message, { type = 'info', duration = 4200 } = {}) => {
    if (!message) return null
    const id = nextId.current++
    // Replace an identical toast instead of stacking duplicates.
    setToasts((list) => [...list.filter((toast) => toast.message !== message), { id, message, type }].slice(-3))
    if (duration > 0) setTimeout(() => dismiss(id), duration)
    return id
  }, [dismiss])

  const api = useMemo(() => ({
    show,
    dismiss,
    success: (message, options) => show(message, { ...options, type: 'success' }),
    error: (message, options) => show(message, { duration: 6000, ...options, type: 'error' }),
    info: (message, options) => show(message, { ...options, type: 'info' }),
  }), [show, dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 z-[90] flex flex-col items-center gap-2 px-4"
        style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 6.25rem)' }}
        role="region"
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className="ux-slide-up pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-white/10 bg-[var(--color-elevated)] px-4 py-3 text-sm shadow-2xl"
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: TONES[toast.type] }} aria-hidden="true" />
              <p className="min-w-0 flex-1 leading-snug text-[var(--color-white)]">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label={t('toast.dismiss')}
                className="-m-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--color-muted)] transition hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
