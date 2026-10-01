import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Settings, Star, UserRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import Segmented from '@/components/ui/Segmented'
import ProfileHeader from '@/components/profile/ProfileHeader'
import ProfileOverview from '@/components/profile/ProfileOverview'
import ProfileFollowing from '@/components/profile/ProfileFollowing'
import ProfileSettings from '@/components/profile/ProfileSettings'
import { playerView, teamView } from '@/components/profile/profileHelpers'

const TABS = ['overview', 'following', 'settings']

/**
 * Profile — three focused screens instead of one endless scroll:
 *   Overview   your progress + a glance at what you follow
 *   Following  full lists, unfollow in one tap
 *   Settings   iOS-style grouped list; each item opens its own screen
 * State lives in the URL (?tab=…&section=…) so Back, refresh and links work.
 */
export default function Profile() {
  const { user, refresh } = useAuth()
  const { t, language } = useLanguage()
  const [params, setParams] = useSearchParams()

  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'overview'
  const section = tab === 'settings' ? params.get('section') : null

  useEffect(() => { refresh().catch(() => {}) }, [refresh])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [tab, section])

  const teams = useMemo(() => (Array.isArray(user?.teams) ? user.teams : []).map((x) => teamView(x, language)).filter(Boolean), [user, language])
  const players = useMemo(() => (Array.isArray(user?.players) ? user.players : []).map((x) => playerView(x, language)).filter(Boolean), [user, language])

  const setTab = (key) => setParams(key === 'overview' ? {} : { tab: key }, { replace: true })
  const openSection = (key) => setParams({ tab: 'settings', section: key })
  const closeSection = () => setParams({ tab: 'settings' })

  const items = [
    { key: 'overview', label: t('profilex.tabOverview'), icon: UserRound },
    { key: 'following', label: t('profilex.tabFollowing'), icon: Star },
    { key: 'settings', label: t('profilex.tabSettings'), icon: Settings },
  ]

  // A settings sub-screen behaves like an iOS "pushed" screen: no header, no tabs.
  if (section) {
    return (
      <div className="mx-auto max-w-2xl">
        <ProfileSettings section={section} onOpenSection={openSection} onCloseSection={closeSection} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <ProfileHeader user={user} onOpenFollowing={() => setTab('following')} />

      <div className="sticky-tabs sticky sticky-below-header z-20 -mx-4 px-4 py-2 nav-glass lg:mx-0 lg:px-0">
        <Segmented items={items} value={tab} onChange={setTab} layoutId="profile-tabs" ariaLabel={t('profile.yourProfile')} />
      </div>

      {tab === 'overview' && <ProfileOverview teams={teams} players={players} onSeeAll={() => setTab('following')} />}
      {tab === 'following' && <ProfileFollowing teams={teams} players={players} />}
      {tab === 'settings' && <ProfileSettings section={null} onOpenSection={openSection} onCloseSection={closeSection} />}
    </div>
  )
}
