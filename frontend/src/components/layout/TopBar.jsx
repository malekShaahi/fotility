import { FiSearch, FiBell, FiSun, FiMoon, FiUser } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '@/context/ThemeContext'
import { useAuth } from '@/context/AuthContext'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
const displayName = (user) => user?.name || user?.username || user?.email?.split('@')[0] || 'Profile'

export default function TopBar() {
  const navigate = useNavigate()
  const { theme, mode, toggleTheme } = useTheme()
  const { user, loggedIn } = useAuth()
  const name = displayName(user)
  return (
    <header className="hidden lg:flex items-center justify-between mb-8">
      <div><h1 className="font-display text-2xl font-semibold tracking-tight">{getGreeting()}</h1><p className="text-sm text-[var(--color-muted)] mt-0.5">Here's what's happening in football today</p></div>
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/search')} className="group flex items-center gap-2.5 w-72 rounded-full pl-4 pr-3 py-2.5 glass text-sm text-[var(--color-muted)] transition-colors duration-200 hover:border-[rgba(18,226,154,0.35)] hover:text-[var(--color-white)]"><FiSearch className="w-4 h-4 shrink-0 transition-colors group-hover:text-[var(--color-emerald)]"/><span className="truncate">Search teams, leagues, matches…</span><span className="ml-auto shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-[var(--color-muted-dim)]">⌘K</span></button>
        <button onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme${mode === 'system' ? ' (currently following system)' : ''}`} className="relative w-10 h-10 rounded-2xl glass flex items-center justify-center hover:border-white/20 transition-colors">{theme === 'light' ? <FiMoon className="w-[17px] h-[17px] text-[var(--color-muted)]"/> : <FiSun className="w-[17px] h-[17px] text-[var(--color-muted)]"/>}</button>
        <button type="button" aria-label="Notifications" className="relative w-10 h-10 rounded-2xl glass flex items-center justify-center hover:border-white/20 transition-colors"><FiBell className="w-[17px] h-[17px] text-[var(--color-muted)]"/><span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-[var(--color-emerald)]"/></button>
        <button type="button" aria-label={loggedIn ? `Open ${name}'s profile` : 'Open profile'} onClick={() => navigate(loggedIn ? '/profile' : '/login')} className="flex h-10 max-w-48 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-2.5 text-sm font-semibold transition-colors hover:border-[rgba(18,226,154,.3)] hover:bg-white/10">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl text-xs font-bold text-[#06070A]" style={{ background: 'linear-gradient(135deg,var(--color-emerald),var(--color-cyan))' }}>{loggedIn ? name.slice(0, 2).toUpperCase() : <FiUser/>}</span><span className="truncate">{name}</span>
        </button>
      </div>
    </header>
  )
}
