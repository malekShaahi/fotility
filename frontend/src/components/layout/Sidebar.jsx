import { NavLink } from 'react-router-dom'
import { navItems } from '@/utils/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import ProfileAvatar from '@/components/profile/ProfileAvatar'

export default function Sidebar() {
  const { user } = useAuth()
  const { t } = useLanguage()
  return (
    <aside className="hidden lg:flex sticky top-6 self-start w-[76px] flex-col items-center justify-between rounded-3xl glass-strong py-6 h-[calc(100dvh-3rem)]">
      <div className="flex flex-col items-center gap-8">
        <img
          src="/favicon.webp"
          alt="Fotility"
          className="hidden lg:block w-10 h-10 shrink-0 object-contain"
        />

        <nav className="flex flex-col gap-2">
          {(navItems ?? []).filter((item) => item?.to !== '/profile').map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} aria-label={t(item.label)}>
              {({ isActive }) => (
                <div className="relative w-11 h-11 flex items-center justify-center rounded-2xl group">
                  {isActive && (
                    <div
                      className="nav-active-pill absolute inset-0 rounded-2xl"
                      style={{ background: 'var(--color-primary-a14)', border: '1px solid var(--color-primary-a30)' }}
                    />
                  )}
                  <item.icon
                    className="relative z-10 w-[19px] h-[19px] transition-colors"
                    style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
                  />
                </div>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <NavLink to="/profile" aria-label={t('common.profile')}>
        <ProfileAvatar user={user} size="sm" editable={false} />
      </NavLink>
    </aside>
  )
}
