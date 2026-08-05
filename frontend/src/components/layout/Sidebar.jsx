import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { navItems } from '@/utils/navigation'
import { useAuth } from '@/context/AuthContext'
import ProfileAvatar from '@/components/profile/ProfileAvatar'

export default function Sidebar() {
  const { user } = useAuth()
  return (
    <aside className="hidden lg:flex sticky top-6 self-start w-[76px] flex-col items-center justify-between rounded-3xl glass-strong py-6 h-[calc(100dvh-3rem)]">
      <div className="flex flex-col items-center gap-8">
        <div
          className="w-10 h-10 rounded-2xl flex items-center justify-center font-display font-bold text-lg"
          style={{ background: 'linear-gradient(135deg, var(--color-emerald), var(--color-electric))', color: '#06070A' }}
        >
          F
        </div>

        <nav className="flex flex-col gap-2">
          {(navItems ?? []).filter((item) => item?.to !== '/profile').map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}>
              {({ isActive }) => (
                <div className="relative w-11 h-11 flex items-center justify-center rounded-2xl group">
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-2xl"
                      style={{ background: 'rgba(18,226,154,0.14)', border: '1px solid rgba(18,226,154,0.3)' }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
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

      <NavLink to="/profile" aria-label="Your profile">
        <ProfileAvatar user={user} size="sm" editable={false} />
      </NavLink>
    </aside>
  )
}
