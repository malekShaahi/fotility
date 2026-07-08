import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { navItems } from '@/utils/navigation'

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-md flex items-center justify-between rounded-[28px] glass-strong px-2 py-2 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
        {(navItems ?? []).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="flex-1">
            {({ isActive }) => (
              <div className="relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-2xl">
                {isActive && (
                  <motion.div
                    layoutId="bottomnav-active"
                    className="absolute inset-x-2 inset-y-1 rounded-2xl -z-10"
                    style={{ background: 'rgba(18,226,154,0.14)' }}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <item.icon
                  className="w-[19px] h-[19px]"
                  style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
                />
                <span
                  className="text-[9.5px] font-medium tracking-tight"
                  style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted-dim)' }}
                >
                  {item.label}
                </span>
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
