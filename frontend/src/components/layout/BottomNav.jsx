import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { navItems } from '@/utils/navigation'

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40">
      {/* iOS-style translucent glass bar */}
      <div
        className="mx-4 mb-2 flex items-center justify-between rounded-[22px] px-1.5 py-1.5"
        style={{
          background: 'color-mix(in srgb, var(--color-void) 55%, transparent)',
          backdropFilter: 'blur(40px) saturate(180%)',
          WebkitBackdropFilter: 'blur(40px) saturate(180%)',
          border: '0.5px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
          boxShadow: '0 0 0 0.5px rgba(0,0,0,0.3), 0 2px 20px rgba(0,0,0,0.25)',
          paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))',
        }}
      >
        {(navItems ?? []).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="flex-1">
            {({ isActive }) => (
              <div className="relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-2xl">
                {isActive && (
                  <motion.div
                    layoutId="bottomnav-active"
                    className="absolute inset-x-1.5 inset-y-1 rounded-2xl -z-10"
                    style={{
                      background: 'var(--color-primary-a12)',
                      border: '0.5px solid var(--color-primary-a18)',
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <item.icon
                  className="w-[20px] h-[20px]"
                  style={{
                    color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)',
                    filter: isActive ? 'drop-shadow(0 0 6px var(--color-primary-a40))' : 'none',
                  }}
                />
                <span
                  className="text-[10px] font-medium tracking-tight"
                  style={{
                    color: isActive ? 'var(--color-emerald)' : 'var(--color-muted-dim)',
                  }}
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