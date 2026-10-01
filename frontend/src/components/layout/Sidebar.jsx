import { NavLink } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { navItems } from '@/utils/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import ProfileAvatar from '@/components/profile/ProfileAvatar'
import useLiveCount from '@/hooks/useLiveCount'

/**
 * Desktop rail. Every destination now carries a visible label: icon-only
 * navigation forces people to guess (or hover) to find out what a button does.
 */
export default function Sidebar() {
  const { user, loggedIn } = useAuth()
  const { t } = useLanguage()
  const liveCount = useLiveCount()
  return (
    <aside className="hidden lg:flex sticky top-6 self-start w-[92px] flex-col items-center justify-between rounded-3xl glass-strong py-6 h-[calc(100dvh-3rem)]">
      <div className="flex flex-col items-center gap-7">
        <NavLink to="/" aria-label={t('topbar.home')}>
          <img src="/favicon.webp" alt="Fotility" className="hidden lg:block w-10 h-10 shrink-0 rounded-xl object-contain" />
        </NavLink>

        <nav className="flex flex-col gap-1.5" aria-label={t('topbar.mainNav')}>
          {(navItems ?? []).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="block w-[76px]">
              {({ isActive }) => (
                <div className="relative flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5">
                  {isActive && (
                    <div
                      className="nav-active-pill absolute inset-0 rounded-2xl"
                      style={{ background: 'var(--color-primary-a14)', border: '1px solid var(--color-primary-a30)' }}
                    />
                  )}
                  <span className="relative z-10">
                    <item.icon
                      className="h-[20px] w-[20px] transition-colors"
                      style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
                      aria-hidden="true"
                    />
                    {item.to === '/live' && liveCount > 0 && (
                      <span
                        className="absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full animate-pulse-ring"
                        style={{ background: 'var(--color-red)' }}
                        role="img"
                        aria-label={t('topbar.liveNowDot')}
                      />
                    )}
                  </span>
                  <span
                    className="relative z-10 max-w-full truncate text-xs font-medium"
                    style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
                  >
                    {t(item.label)}
                  </span>
                </div>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <NavLink to={loggedIn ? '/profile' : '/login'} className="flex w-[76px] flex-col items-center gap-1 rounded-2xl px-1 py-2 hover:bg-white/5">
        {loggedIn ? (
          <ProfileAvatar user={user} size="sm" editable={false} />
        ) : (
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--color-primary-a14)] text-[var(--color-emerald)]">
            <LogIn className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
        <span className="max-w-full truncate text-xs font-medium text-[var(--color-muted)]">
          {loggedIn ? t('common.profile') : t('auth.signIn')}
        </span>
      </NavLink>
    </aside>
  )
}
