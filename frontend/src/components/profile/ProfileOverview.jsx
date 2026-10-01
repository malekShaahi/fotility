import GamificationSection from '@/components/profile/GamificationSection'
import { useLanguage } from '@/context/LanguageContext'
import { FollowStrip } from './ProfileFollowing'

export default function ProfileOverview({ teams, players, onSeeAll }) {
  const { t } = useLanguage()
  return (
    <div className="space-y-6">
      <GamificationSection />
      <FollowStrip title={t('profilex.yourTeams')} items={teams} kind="team" onSeeAll={onSeeAll} emptyText={t('profilex.emptyTeams')} findLabel={t('profile.findTeams')} />
      <FollowStrip title={t('profilex.yourPlayers')} items={players} kind="player" onSeeAll={onSeeAll} emptyText={t('profilex.emptyPlayers')} findLabel={t('profile.findPlayers')} />
    </div>
  )
}
