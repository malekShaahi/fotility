import { useEffect, useState, useRef } from 'react'
import { Search, Bell, Sun, Moon, User, Languages, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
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

  const dim = size === 'sm' ? 'h-9 w-9' : 'w-10 h-10'
  const iconDim = size === 'sm' ? 'h-[17px] w-[17px]' : 'w-[17px] h-[17px]'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('languageSwitcher.switchTo')}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`${size === 'sm' ? 'grid place-items-center rounded-xl' : 'relative rounded-2xl flex items-center justify-center'} ${dim} glass text-[var(--color-muted)] hover:border-white/20 transition-colors`}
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

export default function TopBar() {
  const navigate = useNavigate()
  const { theme, mode, toggleTheme } = useTheme()
  const { user, loggedIn } = useAuth()
  const { t } = useLanguage()
  const name = displayName(user)
  const avatar = userAvatarUrl(user)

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
      {/* Mobile top bar — gives access to search on phones */}
      <header className="lg:hidden sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-3 bg-[var(--color-void)] px-4 py-3">
        <button
          onClick={() => navigate('/')}
          className="font-display text-lg font-bold tracking-tight"
          aria-label="Fotility home"
        >
          Fotility
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/search')}
            aria-label={t('common.search')}
            className="grid h-9 w-9 place-items-center rounded-xl glass text-[var(--color-muted)] hover:text-[var(--color-emerald)]"
          >
            <Search className="h-[17px] w-[17px]" />
          </button>
          <LanguageSwitcher size="sm" />
          <button
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            className="grid h-9 w-9 place-items-center rounded-xl glass text-[var(--color-muted)]"
          >
            {theme === 'light' ? <Moon className="h-[17px] w-[17px]" /> : <Sun className="h-[17px] w-[17px]" />}
          </button>
          <button
            type="button"
            aria-label={loggedIn ? `Open ${name}'s profile` : 'Open profile'}
            onClick={() => navigate(loggedIn ? '/profile' : '/login')}
            className="grid h-9 w-9 place-items-center overflow-hidden rounded-xl text-xs font-bold text-[#06070A]"
            style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}
          >
            {loggedIn && avatar ? <img src={avatar} alt={name} className="h-full w-full object-cover" /> : (loggedIn ? name.slice(0, 2).toUpperCase() : <User />)}
          </button>
        </div>
      </header>

      {/* Desktop top bar */}
      <header className="hidden lg:flex items-center justify-between mb-8">
        <div><h1 className="font-display text-2xl font-semibold tracking-tight">{getGreeting(t)}</h1><p className="text-sm text-[var(--color-muted)] mt-0.5">{t('header.subtitle')}</p></div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/search')} className="group flex items-center gap-2.5 w-72 rounded-full ps-4 pe-3 py-2.5 glass text-sm text-[var(--color-muted)] transition-colors duration-200 hover:border-[var(--color-primary-a35)] hover:text-[var(--color-white)]"><Search className="w-4 h-4 shrink-0 transition-colors group-hover:text-[var(--color-emerald)]"/><span className="truncate">{t('common.searchPlaceholder')}</span><span className="ms-auto shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-[var(--color-muted-dim)]">⌘K</span></button>
          <LanguageSwitcher />
          <button onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme${mode === 'system' ? ' (currently following system)' : ''}`} className="relative w-10 h-10 rounded-2xl glass flex items-center justify-center hover:border-white/20 transition-colors">{theme === 'light' ? <Moon className="w-[17px] h-[17px] text-[var(--color-muted)]"/> : <Sun className="w-[17px] h-[17px] text-[var(--color-muted)]"/>}</button>
          <button type="button" aria-label={t('common.notifications')} className="relative w-10 h-10 rounded-2xl glass flex items-center justify-center hover:border-white/20 transition-colors"><Bell className="w-[17px] h-[17px] text-[var(--color-muted)]"/><span className="absolute top-2 end-2.5 w-1.5 h-1.5 rounded-full bg-[var(--color-emerald)]"/></button>
          <button type="button" aria-label={loggedIn ? `Open ${name}'s profile` : 'Open profile'} onClick={() => navigate(loggedIn ? '/profile' : '/login')} className="flex h-10 max-w-48 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-2.5 text-sm font-semibold transition-colors hover:border-[var(--color-primary-a30)] hover:bg-white/10">
            <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-xl text-xs font-bold text-[#06070A]" style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}>{loggedIn && avatar ? <img src={avatar} alt={name} className="h-full w-full object-cover" /> : (loggedIn ? name.slice(0, 2).toUpperCase() : <User/>)}</span><span className="truncate">{name}</span>
          </button>
        </div>
      </header>
    </>
  )
}
