import { getLocalizedName } from '@/utils/getLocalizedName'
import { playerImageUrl, teamLogoUrl } from '@/utils/images'

export const userName = (user) => user?.name || user?.username || user?.email?.split('@')[0] || 'Fan'
export const userUsername = (user) => user?.username || user?.name || ''
export const isAdmin = (user) => ['admin', 'administrator'].includes(String(user?.role || '').toLowerCase())
export const accountStatus = (user) => ['active', 'banned', 'deleted'].includes(user?.status) ? user.status : 'active'
export const isVerifiedUser = (user) => !!(user?.isEmailVerified || user?.emailVerified)
export const sessionsFrom = (response) =>
  response?.userSessions || response?.sessions || response?.data?.userSessions || response?.data?.sessions ||
  (Array.isArray(response?.data) ? response.data : [])

/** Normalise a followed team from the API into what the UI needs. */
export const teamView = (team, language) => {
  const id = team?.id ?? team?.teamId ?? team?._id
  if (!id) return null
  return {
    id,
    name: getLocalizedName({ name: team?.name || team?.teamName, nameFa: team?.nameFa }, language) || `Team ${id}`,
    logo: team?.teamLogo || team?.logo || teamLogoUrl(id),
    sub: team?.primaryLeagueName || team?.leagueName || '',
  }
}

/** Normalise a followed player. */
export const playerView = (player, language) => {
  const id = player?.id ?? player?.playerId ?? player?._id
  if (!id) return null
  return {
    id,
    name: getLocalizedName({ name: player?.name || player?.playerName, nameFa: player?.nameFa }, language) || `Player ${id}`,
    // The photo is always built from the FotMob id, so it shows even when the
    // API did not send an image field. The API value is only a backup.
    logo: playerImageUrl(id),
    altLogo: player?.playerIcon || player?.imageUrl || player?.image || '',
    sub: player?.primaryTeam?.name || player?.teamName || '',
  }
}
