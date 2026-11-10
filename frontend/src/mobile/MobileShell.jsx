import { NavLink, useLocation } from 'react-router-dom'
import OfflineBanner from '@/components/ui/OfflineBanner'
import { useLanguage } from '@/context/LanguageContext'
import useLiveCount from '@/hooks/useLiveCount'
import { IHome, ICalendar, IStar, ITrophy, FLogo } from './icons'
import { MHeader } from './ui'
import './mobile.css'

const NAV = [
  { to: '/', key: 'home', icon: IHome, end: true },
  { to: '/matches', key: 'matches', icon: ICalendar },
  { to: '/my-teams', key: 'myTeams', icon: IStar },
  { to: '/leagues', key: 'leagues', icon: ITrophy },
]

/** Routes that render their own full-bleed header. Everything else gets a generic one. */
const OWN_HEADER = [/^\/$/, /^\/matches$/, /^\/live$/, /^\/my-teams$/, /^\/leagues(\/\d+)?$/, /^\/team\/[^/]+$/, /^\/match\/[^/]+$/, /^\/player\/[^/]+$/]

function BottomNav() {
  const { t } = useLanguage()
  const live = useLiveCount()
  return (
    <nav className="m-nav" aria-label={t('topbar.mainNav')}>
      {NAV.map(({ to, key, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end}>
          <Icon size={24} />
          <span>{t(`mobile.nav.${key}`)}</span>
          {key === 'matches' && live > 0 ? <i className="dot" role="img" aria-label={t('topbar.liveNowDot')} /> : null}
        </NavLink>
      ))}
    </nav>
  )
}

function genericTitle(pathname, t) {
  if (pathname.startsWith('/search')) return t('pages.search')
  if (pathname.startsWith('/profile')) return t('common.profile')
  if (pathname.startsWith('/challenges')) return t('nav.challenges')
  if (pathname.startsWith('/admin')) return 'Admin'
  return t('mobile.brand')
}

export default function MobileShell({ children }) {
  const { pathname } = useLocation()
  const { t } = useLanguage()
  const own = OWN_HEADER.some((re) => re.test(pathname))
  const isAuth = /^\/(login|register|forgot-password|resend-email|verify-email|reset-password)/.test(pathname)
  return (
    <div className="m-app">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--m-green)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">
        {t('topbar.skipToContent')}
      </a>
      <OfflineBanner />
      <main id="main-content">
        {own ? children : (
          <div className="m-page">
            <MHeader
              back={!isAuth}
              fallback="/"
              title={isAuth ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><FLogo size={22} />{t('mobile.brand')}</span> : genericTitle(pathname, t)}
              onDark={false}
            />
            <div className="m-legacy">{children}</div>
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  )
}
