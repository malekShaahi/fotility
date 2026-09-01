import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { X, ExternalLink } from 'lucide-react'
import MissionProgress from './MissionProgress'
import { useLanguage } from '@/context/LanguageContext'

/**
 * "View all missions" modal. Follows the same portal/dialog pattern as the
 * existing ConfirmModal: Escape closes it and body scroll is locked while open.
 * Active missions are listed before completed ones.
 */
export default function MissionsModal({ open, missions, onClose }) {
  const { t } = useLanguage()
  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const close = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', close)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', close)
    }
  }, [open, onClose])

  if (!open) return null

  const list = Array.isArray(missions) ? missions : []
  const active = list.filter((mission) => !mission.completed)
  const completed = list.filter((mission) => mission.completed)

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="missions-title"
        className="my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[var(--color-surface,#11131a)] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="missions-title" className="font-display text-xl font-semibold">{t('profile.dailyMissionsModal')}</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{t('profile.earnXpDesc')}</p>
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--color-muted)] transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {list.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-[var(--color-muted)]">
            {t('profile.noActiveMissionsModal')}
          </p>
        ) : (
          <div className="mt-4 max-h-[60vh] space-y-5 overflow-y-auto pr-1">
            {active.length > 0 && (
              <div>
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                  {t('profile.inProgress')}
                </h3>
                <div className="divide-y divide-white/[.04]">
                  {active.map((mission, index) => (
                    <MissionProgress key={mission.id ?? index} {...mission} />
                  ))}
                </div>
              </div>
            )}
            {completed.length > 0 && (
              <div>
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                  {t('profile.completedSection')}
                </h3>
                <div className="divide-y divide-white/[.04]">
                  {completed.map((mission, index) => (
                    <MissionProgress key={mission.id ?? index} {...mission} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Link to full Challenges page */}
        <div className="mt-4 border-t border-white/5 pt-4">
          <Link
            to="/challenges"
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/5 bg-white/[.03] px-4 py-2.5 text-sm font-medium text-[var(--color-emerald)] transition hover:bg-white/[.06]"
          >
            {t('profile.viewFullChallenges')}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  )
}
