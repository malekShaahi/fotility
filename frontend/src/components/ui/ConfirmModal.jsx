import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function ConfirmModal({ open, title, description, confirmLabel, busy, danger = false, error, onCancel, onConfirm }) {
  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const close = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
    window.addEventListener('keydown', close)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', close) }
  }, [open, busy, onCancel])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[var(--color-surface,#11131a)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><h2 id="confirm-title" className="font-display text-xl font-semibold">{title}</h2><p className="mt-2 text-sm text-[var(--color-muted)]">{description}</p></div><button type="button" aria-label="Close dialog" onClick={onCancel} disabled={busy} className="rounded-lg p-1.5 text-[var(--color-muted)] transition-colors hover:bg-white/10"><X className="h-4 w-4" /></button></div>
        {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={onCancel} disabled={busy} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10">Cancel</button><button type="button" onClick={onConfirm} disabled={busy} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${danger ? 'border-red-400/20 bg-red-500/15 text-red-200 hover:bg-red-500/25' : 'border-[var(--color-primary-a25)] bg-[var(--color-primary-a13)] text-[var(--color-emerald)] hover:bg-[var(--color-primary-a20)]'}`}>{busy ? 'Please wait…' : confirmLabel}</button></div>
      </div>
    </div>, document.body,
  )
}
