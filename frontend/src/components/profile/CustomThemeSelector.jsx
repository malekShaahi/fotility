import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Crown, Palette, RefreshCw, RotateCcw, X } from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useCustomTheme } from '@/context/CustomThemeContext'
import { useLanguage } from '@/context/LanguageContext'
import { friendlyMessage } from '@/utils/friendlyError'

const themesFrom = (response) => response?.themes || response?.data?.themes || (Array.isArray(response?.data) ? response.data : [])
const isPremium = (user) => ['admin', 'administrator', 'premium'].includes(String(user?.role || '').toLowerCase())
const gradientCss = (gradient) => {
  const g = gradient || {}
  const stops = [g.color1 || '#30d158', g.color2 || '#0a84ff', g.color3].filter(Boolean)
  return `linear-gradient(${g.deg || '135'}deg, ${stops.join(', ')})`
}

function PremiumSheet({ open, onClose }) {
  const { t } = useLanguage()
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" className="list-group my-auto w-full max-w-sm p-5 shadow-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: '#ff9500' }}>
            <Crown className="h-5 w-5 text-[#ffffff]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold">{t('theme.premiumTitle')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-muted)]">{t('theme.premiumBody')}</p>
          </div>
          <button type="button" aria-label={t('theme.close')} onClick={onClose} className="-m-1.5 grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--color-muted)] hover:bg-white/10">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <button type="button" onClick={onClose} className="admin-btn admin-btn-solid mt-5 w-full">{t('theme.close')}</button>
      </div>
    </div>,
    document.body,
  )
}

function ThemeSwatch({ theme, isActive, busy, canActivate, onActivate, onShowPremium }) {
  const { t } = useLanguage()
  const name = theme?.themeName || t('theme.unknown')
  const handleClick = () => (canActivate ? onActivate(name) : onShowPremium())
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={isActive}
      className="flex w-20 shrink-0 flex-col items-center gap-1.5 disabled:opacity-70"
    >
      <span
        className="relative grid h-16 w-16 place-items-center rounded-full ring-2 transition-transform active:scale-95"
        style={{ background: gradientCss(theme?.gradient), '--tw-ring-color': isActive ? 'var(--color-emerald)' : 'transparent' }}
      >
        {busy ? (
          <RefreshCw className="h-5 w-5 animate-spin text-[#ffffff]" aria-hidden="true" />
        ) : isActive ? (
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#ffffff]"><Check className="h-3.5 w-3.5 text-[#06070a]" aria-hidden="true" /></span>
        ) : !canActivate ? (
          <Crown className="h-4 w-4 text-[#ffffff] drop-shadow" aria-hidden="true" />
        ) : null}
      </span>
      <span className="max-w-full truncate text-center text-xs font-medium">{name}</span>
    </button>
  )
}

export default function CustomThemeSelector() {
  const { t } = useLanguage()
  const { user, refresh } = useAuth()
  const { activeThemeName, activateTheme, applyTheme, removeActiveTheme } = useCustomTheme()

  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const [premiumOpen, setPremiumOpen] = useState(false)

  const premium = isPremium(user)

  const loadThemes = useCallback(async () => {
    setLoading(true); setError('')
    try { setThemes(themesFrom(await api.getThemes())) }
    catch (err) { setError(friendlyMessage(err)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadThemes() }, [loadThemes])

  const handleActivate = async (themeName) => {
    setBusy(themeName); setError('')
    try {
      const fullTheme = await activateTheme(themeName)
      if (fullTheme) applyTheme(fullTheme)
      await refresh()
    } catch (err) { setError(friendlyMessage(err)) }
    finally { setBusy('') }
  }

  const handleRemove = async () => {
    setRemoving(true); setError('')
    try { await removeActiveTheme(); await refresh() }
    catch (err) { setError(friendlyMessage(err)) }
    finally { setRemoving(false) }
  }

  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: '#af52de' }}>
            <Palette className="h-[18px] w-[18px] text-[#ffffff]" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-[0.9375rem] font-semibold">{t('theme.customThemes')}</h3>
            <p className="text-xs text-[var(--color-muted)]">{premium ? t('theme.chooseTheme') : t('theme.premiumUpsell')}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {activeThemeName && (
            <button type="button" onClick={handleRemove} disabled={removing} aria-label={t('theme.reset')} className="grid h-9 w-9 place-items-center rounded-full text-[var(--color-red)] transition hover:bg-red-500/10 disabled:opacity-60">
              <RotateCcw className={`h-4 w-4 ${removing ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={loadThemes} disabled={loading} aria-label={t('common.refresh')} className="grid h-9 w-9 place-items-center rounded-full text-[var(--color-muted)] transition hover:bg-white/10 disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mb-3 rounded-xl bg-red-500/10 p-3 text-xs text-[var(--color-red)]">{error}</p>}

      {loading ? (
        <div className="flex flex-wrap gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex w-20 flex-col items-center gap-1.5">
              <div className="skeleton h-16 w-16 rounded-full" />
              <div className="skeleton h-3 w-12 rounded" />
            </div>
          ))}
        </div>
      ) : themes.length > 0 ? (
        <div className="flex flex-wrap gap-4">
          {themes.map((theme) => (
            <ThemeSwatch
              key={theme?.themeName || Math.random()}
              theme={theme}
              isActive={activeThemeName === theme?.themeName}
              busy={busy === theme?.themeName}
              canActivate={premium}
              onActivate={handleActivate}
              onShowPremium={() => setPremiumOpen(true)}
            />
          ))}
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-[var(--color-muted)]">{t('theme.empty')}</p>
      )}

      <PremiumSheet open={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
