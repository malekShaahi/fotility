import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Palette, RefreshCw, Check, X, Crown, RotateCcw } from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useCustomTheme } from '@/context/CustomThemeContext'
import { useLanguage } from '@/context/LanguageContext'

const themesFrom = (response) => response?.themes || response?.data?.themes || (Array.isArray(response?.data) ? response.data : [])
const isPremium = (user) => ['admin', 'administrator', 'premium'].includes(String(user?.role || '').toLowerCase())

function PremiumModal({ open, onClose }) {
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" className="my-auto w-full max-w-sm rounded-2xl border border-white/10 bg-[var(--color-surface,#11131a)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-300">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">Premium Feature</h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">Custom themes are only available for premium users.</p>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-[var(--color-muted)] hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function ThemeCircleCard({ theme, isActive, busy, canActivate, onActivate, onShowPremium }) {
  const gradient = theme?.gradient || {}
  const c1 = gradient.color1 || '#12e29a'
  const c2 = gradient.color2 || '#3e7bfa'
  const c3 = gradient.color3 || ''
  const deg = gradient.deg || '135'
  const colors = c3 ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c2}`
  const { t } = useLanguage()
  const name = theme?.themeName || t('theme.unknown')

  const handleActivate = () => {
    if (!canActivate) {
      onShowPremium()
      return
    }
    onActivate(name)
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <button
          onClick={handleActivate}
          disabled={busy}
          className={`group relative h-20 w-20 rounded-full border-2 transition-all duration-200 sm:h-24 sm:w-24 ${
            isActive
              ? 'border-[var(--color-emerald)] shadow-[0_0_20px_var(--color-primary-a25)]'
              : 'border-white/10 hover:border-white/25 hover:scale-105'
          }`}
          style={{ background: `linear-gradient(${deg}deg, ${colors})` }}
          title={name}
        >
          {isActive && (
            <span className="absolute -right-0.5 -top-0.5 grid h-6 w-6 place-items-center rounded-full bg-[var(--color-emerald)] text-[#06070a]">
              <Check className="h-3.5 w-3.5" />
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/40">
              <RefreshCw className="h-5 w-5 animate-spin text-white" />
            </span>
          )}
        </button>
      </div>
      <p className="max-w-[96px] truncate text-center text-xs font-medium sm:max-w-[112px]">{name}</p>
      <button
        onClick={handleActivate}
        disabled={busy || isActive}
        className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
          isActive
            ? 'bg-[var(--color-primary-a12)] text-[var(--color-emerald)]'
            : canActivate
              ? 'bg-white/5 text-[var(--color-muted)] hover:bg-white/10 hover:text-[var(--color-white)]'
              : 'bg-amber-500/8 text-amber-300/70 hover:bg-amber-500/15 hover:text-amber-300'
        } disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {isActive ? t('theme.active') : canActivate ? t('theme.activate') : t('theme.upgrade')}
      </button>
    </div>
  )
}

export default function CustomThemeSelector() {
  const { user, refresh } = useAuth()
  const { activeThemeName, activateTheme, applyTheme, removeActiveTheme } = useCustomTheme()

  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const [premiumModalOpen, setPremiumModalOpen] = useState(false)

  const premium = isPremium(user)

  const loadThemes = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.getThemes()
      setThemes(themesFrom(response))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadThemes() }, [loadThemes])

  const handleActivate = async (themeName) => {
    setBusy(themeName)
    setError('')
    try {
      const fullTheme = await activateTheme(themeName)
      if (fullTheme) {
        applyTheme(fullTheme)
      }
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  const handleRemoveTheme = async () => {
    setRemoving(true)
    setError('')
    try {
      await removeActiveTheme()
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <>
      <div className="rounded-2xl border border-white/5 bg-white/[.02] p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="text-[var(--color-violet)]" />
            <h3 className="font-display text-sm font-semibold">Custom Themes</h3>
          </div>
          <div className="flex items-center gap-2">
            {activeThemeName && (
              <button
                onClick={handleRemoveTheme}
                disabled={removing}
                className="inline-flex items-center gap-1 rounded-lg bg-red-500/8 px-2.5 py-1.5 text-xs text-red-300 transition hover:bg-red-500/15 disabled:opacity-60"
                {...{title: t('theme.removeActive')}}
              >
                <RotateCcw className={`h-3 w-3 ${removing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            <button
              onClick={loadThemes}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-[var(--color-muted)] transition hover:bg-white/10 disabled:opacity-60"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <p className="mb-4 text-xs text-[var(--color-muted)]">
          {premium
            ? 'Choose a custom theme to personalize your experience.'
            : 'Upgrade to premium to unlock custom themes.'}
        </p>

        {error && <p className="mb-3 rounded-xl bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}

        {loading ? (
          <div className="flex flex-wrap justify-center gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="skeleton h-20 w-20 rounded-full sm:h-24 sm:w-24" />
                <div className="skeleton h-3 w-16 rounded" />
                <div className="skeleton h-6 w-16 rounded-lg" />
              </div>
            ))}
          </div>
        ) : themes.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
            {themes.map((theme) => (
              <ThemeCircleCard
                key={theme?.themeName || Math.random()}
                theme={theme}
                isActive={activeThemeName === theme?.themeName}
                busy={busy === theme?.themeName}
                canActivate={premium}
                onActivate={handleActivate}
                onShowPremium={() => setPremiumModalOpen(true)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 py-6 text-center">
            <Palette className="mb-2 h-6 w-6 text-[var(--color-muted-dim)]" />
            <p className="text-xs text-[var(--color-muted)]">No custom themes available.</p>
          </div>
        )}
      </div>

      <PremiumModal open={premiumModalOpen} onClose={() => setPremiumModalOpen(false)} />
    </>
  )
}
