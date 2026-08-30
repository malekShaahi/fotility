import { NavLink } from 'react-router-dom'
import { navItems } from '@/utils/navigation'
import { useLanguage } from '@/context/LanguageContext'

export default function BottomNav() {
  const { t } = useLanguage()
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40">
      {/* iOS-style translucent glass bar. Blur is applied via CSS only on
          devices with a real pointer — on phones the bar is near-opaque so
          scrolling content behind it never triggers blur repaints. */}
      <div className="bottomnav-bar mx-4 mb-2 flex items-center justify-between rounded-[22px] px-1.5 py-1.5">
        {(navItems ?? []).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="flex-1">
            {({ isActive }) => (
              <div className="relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-2xl">
                {isActive && (
                  <div
                    className="nav-active-pill absolute inset-x-1.5 inset-y-1 rounded-2xl -z-10"
                    style={{
                      background: 'var(--color-primary-a12)',
                      border: '0.5px solid var(--color-primary-a18)',
                    }}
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
                  {t(item.label)}
                </span>
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
