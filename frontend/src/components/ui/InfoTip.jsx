import { useEffect, useId, useRef, useState } from 'react'
import { CircleHelp } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

/**
 * Small "?" button that explains football/stats jargon (xG, momentum,
 * head-to-head) in one plain sentence. Tap to open, tap outside / Esc to close.
 */
export default function InfoTip({ text, label, className = '' }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (ref.current && !ref.current.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('touchstart', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('touchstart', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!text) return null
  return (
    <span ref={ref} className={`relative inline-flex align-middle ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={label || t('glossary.what')}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="-m-2 grid h-9 w-9 place-items-center rounded-full text-[var(--color-muted)] transition hover:text-[var(--color-emerald)]"
      >
        <CircleHelp className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="ux-slide-up absolute start-1/2 top-full z-40 mt-2 w-64 max-w-[80vw] -translate-x-1/2 rounded-xl border border-white/10 bg-[var(--color-elevated)] p-3 text-start text-xs font-normal normal-case leading-relaxed tracking-normal text-[var(--color-white)] shadow-2xl rtl:translate-x-1/2"
        >
          {text}
        </span>
      )}
    </span>
  )
}
