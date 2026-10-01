import { useEffect, useState, useRef } from 'react'
import { Search, Sun, Moon, Languages, Check } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '@/context/ThemeContext'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { userAvatarUrl } from '@/services/user.service'

function getGreeting(t) {
  const hour = new Date().getHours()
  if (hour < 5) return t('header.greetingNight')
  if (hour < 12) return t('header.greetingMorning')
  if (hour < 18) return t('header.greetingAfternoon')
  return t('header.greetingEvening')
}
const displayName = (user) => user?.name || user?.username || user?.email?.split('@')[0] || 'Profile'

/** Compact language switcher — dropdown of available languages with a
 *  clear "currently selected" indicator. Works identically on desktop and
 *  mobile; closes on outside click / Escape / selection. */
function LanguageSwitcher({ size = 'md' }) {
  const { language, setLanguage, languages, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const dim = size === 'sm' ? 'h-10 w-10' : 'w-10 h-10'
  const iconDim = 'h-[18px] w-[18px]'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('languageSwitcher.switchTo')}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`${size === 'sm' ? 'grid place-items-center' : 'relative flex items-center justify-center'} ${dim} glass-control text-[var(--color-muted)] transition-colors`}
      >
        <Languages className={iconDim} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t('languageSwitcher.label')}
          className="absolute end-0 top-full z-40 mt-2 w-40 overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-surface)] py-1.5 shadow-2xl"
        >
          {languages.map((lang) => {
            const active = lang.code === language
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { setLanguage(lang.code); setOpen(false) }}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-sm transition-colors ${active ? 'text-[var(--color-emerald)]' : 'text-[var(--color-white)] hover:bg-white/5'}`}
              >
                <span>{lang.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function AccountButton({ compact = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loggedIn } = useAuth()
  const { t } = useLanguage()
  const name = displayName(user)
  const avatar = userAvatarUrl(user)

  if (!loggedIn) {
    // A plain "Sign in" label beats an anonymous person icon nobody recognises as a button.
    return (
      <button
        type="button"
        onClick={() => navigate('/login', { state: { from: location } })}
        className="inline-flex h-10 items-center rounded-full bg-[var(--color-emerald)] px-4 text-sm font-semibold text-[#06070A] transition hover:brightness-110 active:scale-[.97]"
      >
        {t('auth.signIn')}
      </button>
    )
  }

  return (
    <button
      type="button"
      aria-label={t('topbar.openProfile')}
      onClick={() => navigate('/profile')}
      className={compact
        ? 'grid h-10 w-10 place-items-center overflow-hidden rounded-xl text-xs font-bold text-[#06070A]'
        : 'flex h-10 max-w-48 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-2.5 text-sm font-semibold transition-colors hover:border-[var(--color-primary-a30)] hover:bg-white/10'}
      style={compact ? { background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' } : undefined}
    >
      {compact ? (
        avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : name.slice(0, 2).toUpperCase()
      ) : (
        <>
          <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-xl text-xs font-bold text-[#06070A]" style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}>
            {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : name.slice(0, 2).toUpperCase()}
          </span>
          <span className="truncate">{name}</span>
        </>
      )}
    </button>
  )
}

export default function TopBar() {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { loggedIn } = useAuth()
  const { t } = useLanguage()
  const themeLabel = theme === 'light' ? t('topbar.switchToDark') : t('topbar.switchToLight')
  const ThemeIcon = theme === 'light' ? Moon : Sun

  // ⌘K / Ctrl+K shortcut to open search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        navigate('/search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <>
      {/* Mobile top bar. Fixed height + safe-area padding: sticky elements below use --sticky-top to sit under it. */}
      <header
        className="lg:hidden sticky top-0 z-30 -mx-4 mb-3 flex items-center justify-between gap-2 nav-glass px-4"
        style={{ height: 'var(--mobile-header-h)', paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex min-w-0 items-center gap-2 font-display text-lg font-bold tracking-tight"
          aria-label={t('topbar.home')}
        >
          <img src="/favicon.webp" alt="" className="h-8 w-8 shrink-0 rounded-[9px] object-contain" />
          <span className="hidden min-[400px]:inline">Fotility</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label={t('common.search')}
            className="grid h-10 w-10 place-items-center glass-control text-[var(--color-muted)] hover:text-[var(--color-emerald)]"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <LanguageSwitcher size="sm" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            className="grid h-10 w-10 place-items-center glass-control text-[var(--color-muted)]"
          >
            <ThemeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <AccountButton compact />
        </div>
      </header>

      {/* Desktop top bar */}
      <header className="hidden lg:flex items-center justify-between mb-8">
        <div>
          <p className="font-display text-lg font-semibold tracking-tight">{getGreeting(t)}</p>
          <p className="text-sm text-[var(--color-muted)] mt-0.5">{t('header.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="group flex w-72 items-center gap-2.5 rounded-full py-2.5 ps-4 pe-3 glass-control text-sm text-[var(--color-muted)] transition-colors duration-200 hover:border-[var(--color-primary-a35)] hover:text-[var(--color-white)]"
          >
            <Search className="h-4 w-4 shrink-0 transition-colors group-hover:text-[var(--color-emerald)]" aria-hidden="true" />
            <span className="truncate">{t('common.searchPlaceholder')}</span>
            <span className="ms-auto shrink-0 rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-xs text-[var(--color-muted-dim)]">⌘K</span>
          </button>
          <LanguageSwitcher />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            className="relative flex h-10 w-10 items-center justify-center glass-control transition-colors hover:border-white/20"
          >
            <ThemeIcon className="h-[18px] w-[18px] text-[var(--color-muted)]" aria-hidden="true" />
          </button>
          {!loggedIn && (
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="inline-flex h-10 items-center rounded-full glass-control px-4 text-sm font-semibold"
            >
              {t('auth.createAccount')}
            </button>
          )}
          <AccountButton />
        </div>
      </header>
    </>
  )
}
