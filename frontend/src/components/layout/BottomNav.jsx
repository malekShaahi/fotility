import { NavLink } from 'react-router-dom'
import { navItems } from '@/utils/navigation'
import { useLanguage } from '@/context/LanguageContext'
import useLiveCount from '@/hooks/useLiveCount'

export default function BottomNav() {
  const { t } = useLanguage()
  const liveCount = useLiveCount()
  return (
    <nav className="lg:hidden fixed inset-x-0 bottom-0 z-40 max-w-full" aria-label={t('topbar.mainNav')}>
      {/* iOS-style translucent glass bar. Blur is applied via CSS only on
          devices with a real pointer — on phones the bar is near-opaque so
          scrolling content behind it never triggers blur repaints. */}
      <div className="bottomnav-bar mx-3 mb-2 flex items-center justify-between rounded-[22px] px-1 py-1.5">
        {(navItems ?? []).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="min-w-0 flex-1">
            {({ isActive }) => (
              <div className="relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5">
                {isActive && (
                  <div
                    className="nav-active-pill absolute inset-x-1 inset-y-0.5 rounded-2xl -z-10"
                    style={{
                      background: 'var(--color-primary-a12)',
                      border: '0.5px solid var(--color-primary-a18)',
                    }}
                  />
                )}
                <span className="relative">
                  <item.icon
                    className="h-[22px] w-[22px]"
                    aria-hidden="true"
                    style={{
                      color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)',
                      filter: isActive ? 'drop-shadow(0 0 6px var(--color-primary-a40))' : 'none',
                    }}
                  />
                  {item.to === '/live' && liveCount > 0 && (
                    <span
                      className="absolute -end-1 -top-0.5 h-2.5 w-2.5 rounded-full animate-pulse-ring"
                      style={{ background: 'var(--color-red)' }}
                      role="img"
                      aria-label={t('topbar.liveNowDot')}
                    />
                  )}
                </span>
                <span
                  className="max-w-full truncate px-0.5 text-[11px] font-medium leading-tight"
                  style={{ color: isActive ? 'var(--color-emerald)' : 'var(--color-muted)' }}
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
