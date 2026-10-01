import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

/**
 * Confirmation dialog.
 * For irreversible actions pass `confirmWord` (e.g. "DELETE"): the confirm
 * button stays disabled until the person types it — a plain "Are you sure?"
 * is too easy to tap through by accident.
 */
export default function ConfirmModal({ open, title, description, confirmLabel, busy, danger = false, error, onCancel, onConfirm, confirmWord }) {
  const { t } = useLanguage()
  const [typed, setTyped] = useState('')

  useEffect(() => { if (!open) setTyped('') }, [open])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const close = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
    window.addEventListener('keydown', close)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', close) }
  }, [open, busy, onCancel])
  if (!open) return null

  const wordOk = !confirmWord || typed.trim().toLowerCase() === confirmWord.toLowerCase()
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[var(--color-surface,#11131a)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="confirm-title" className="font-display text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{description}</p>
          </div>
          <button type="button" onClick={onCancel} disabled={busy} aria-label={t('glossary.close')} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[var(--color-muted)] transition-colors hover:bg-white/10">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {confirmWord && (
          <label className="mt-4 block text-sm">
            <span className="text-[var(--color-muted)]">{t('deleteAccountx.typeToConfirm', { word: confirmWord })}</span>
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder={t('deleteAccountx.placeholder')}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 outline-none focus:border-red-400/60"
            />
          </label>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-[var(--color-red)]">{error}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="min-h-11 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10">{t('dialog.cancel')}</button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy || !wordOk}
            className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${danger ? 'bg-red-500 text-[#ffffff] hover:bg-red-400' : 'bg-[var(--color-emerald)] text-[#06070A] hover:brightness-110'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>, document.body,
  )
}
