import { Link } from 'react-router-dom'
import { BadgeCheck, Shield } from 'lucide-react'
import ProfileAvatar from '@/components/profile/ProfileAvatar'
import { useLanguage } from '@/context/LanguageContext'
import { isAdmin, isVerifiedUser, userName, userUsername } from './profileHelpers'

function Stat({ value, label, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} className="min-w-0 flex-1 px-2 py-3 text-center transition-colors hover:bg-white/[.03]">
      <p className="whitespace-nowrap font-display text-lg font-bold leading-tight">{value}</p>
      <p className="mt-0.5 truncate text-xs text-[var(--color-muted)]">{label}</p>
    </Tag>
  )
}

/**
 * Identity card: photo, name, email, and three key numbers.
 * Deliberately plain — no cover art, no badges nobody asked for.
 */
export default function ProfileHeader({ user, onOpenFollowing }) {
  const { t, language } = useLanguage()
  const verified = isVerifiedUser(user)
  const username = userUsername(user)
  const name = userName(user)
  const teams = Array.isArray(user?.teams) ? user.teams.length : 0
  const players = Array.isArray(user?.players) ? user.players.length : 0
  const since = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US', { month: 'short', year: 'numeric' })
    : '—'

  return (
    <section className="list-group">
      <div className="flex items-center gap-4 px-5 pb-4 pt-5">
        <ProfileAvatar user={user} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-bold tracking-tight">{name}</h1>
          <p className="truncate text-sm text-[var(--color-muted)]">
            {username && username !== name ? `@${username} · ` : ''}{user?.email || t('profile.noEmail')}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-a14)] px-2.5 py-1 text-xs font-semibold text-[var(--color-emerald)]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> {t('profile.verified')}
              </span>
            ) : user?.email ? (
              <Link
                to={`/resend-email?email=${encodeURIComponent(user.email)}`}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[var(--color-amber)]/15 px-3 text-xs font-semibold text-[var(--color-amber)]"
              >
                {t('profilex.notVerified')} · {t('profilex.verifyNow')}
              </Link>
            ) : null}
            {isAdmin(user) && (
              <Link to="/admin" className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[var(--color-electric)]/15 px-3 text-xs font-semibold text-[var(--color-electric)]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" /> {t('profile.adminPanel')}
              </Link>
            )}
          </div>
        </div>
      </div>
      {user?.bio && <p className="px-5 pb-4 text-sm leading-relaxed text-[var(--color-muted)]">{user.bio}</p>}

      <div className="flex divide-x divide-[color-mix(in_srgb,var(--color-white)_10%,transparent)] border-t border-[color-mix(in_srgb,var(--color-white)_10%,transparent)] rtl:divide-x-reverse">
        <Stat value={teams} label={t('profile.statTeams')} onClick={onOpenFollowing} />
        <Stat value={players} label={t('profile.statPlayers')} onClick={onOpenFollowing} />
        <Stat value={since} label={t('profile.statMemberSince')} />
      </div>
    </section>
  )
}
