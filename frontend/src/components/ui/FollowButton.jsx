import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, Loader, Plus } from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'

/**
 * Follow / unfollow a team or player.
 *
 * - Visible to everyone. Signed-out visitors used to see no button at all,
 *   so they never learned that following exists. Tapping it now takes them
 *   to sign-in with an explanation, then brings them back to this page.
 * - A failed request shows a toast and rolls back; it never replaces the
 *   whole page with an error (it used to).
 * - "Following" shows a check mark (the old icon was a user-with-X, which
 *   looked like "remove").
 */
export default function FollowButton({ kind, id, name = '', className = '', style }) {
  const { loggedIn, refresh, isTeamFollowed, isPlayerFollowed } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [optimistic, setOptimistic] = useState(null)

  useEffect(() => { setOptimistic(null) }, [kind, id])

  const isTeam = kind === 'team'
  const serverFollowing = isTeam ? isTeamFollowed(id) : isPlayerFollowed(id)
  const following = optimistic !== null ? optimistic : serverFollowing

  const onClick = async () => {
    if (!loggedIn) {
      navigate('/login', { state: { from: location, reason: 'follow' } })
      return
    }
    if (busy) return
    const wasFollowing = following
    setBusy(true)
    setOptimistic(!wasFollowing)
    try {
      const call = isTeam
        ? (wasFollowing ? api.unfollowTeam : api.followTeam)
        : (wasFollowing ? api.unfollowPlayer : api.followPlayer)
      await call(id)
      const key = `follow.${wasFollowing ? 'unfollowed' : 'followed'}${isTeam ? 'Team' : 'Player'}`
      toast.success(t(key, { name }))
      refresh().catch(() => {})
    } catch (error) {
      setOptimistic(wasFollowing)
      toast.error(friendlyMessage(error, t('follow.failed')))
    } finally {
      setBusy(false)
    }
  }

  const label = following ? t('common.following') : t('common.follow')
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={loggedIn ? following : undefined}
      aria-label={name ? t(following ? 'follow.unfollowAria' : 'follow.followAria', { name }) : undefined}
      className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[.98] disabled:opacity-70 sm:w-auto ${className}`}
      style={style}
    >
      {busy ? <Loader className="h-4 w-4 animate-spin" aria-hidden="true" /> : following ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
      {label}
    </button>
  )
}
