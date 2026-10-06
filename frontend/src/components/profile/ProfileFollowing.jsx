import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Shield, User } from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { friendlyMessage } from '@/utils/friendlyError'
import { ListGroup, ListRow } from './ListGroup'
import { playerView, teamView } from './profileHelpers'

function Thumb({ src, altSrc, name, kind }) {
  // Try the primary image first, then the backup, then the icon.
  const [step, setStep] = useState(0)
  const Fallback = kind === 'team' ? Shield : User
  const candidates = [src, altSrc].filter(Boolean)
  const current = candidates[step]
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/[.06]">
      {current ? (
        <img key={current} src={current} alt="" loading="lazy" onError={() => setStep((n) => n + 1)} className={`h-full w-full ${kind === 'team' ? 'object-contain p-1' : 'object-cover'}`} />
      ) : (
        <Fallback className="h-5 w-5 text-[var(--color-muted)]" aria-hidden="true" />
      )}
      <span className="sr-only">{name}</span>
    </span>
  )
}

/** Horizontal preview strip used on Overview. */
export function FollowStrip({ title, items, kind, onSeeAll, emptyText, findLabel }) {
  const { t } = useLanguage()
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {items.length > 0 && (
          <button type="button" onClick={onSeeAll} className="inline-flex min-h-9 items-center text-sm font-medium text-[var(--color-emerald)] hover:underline">
            {t('profilex.seeAll')}
          </button>
        )}
      </div>
      {items.length > 0 ? (
        <ul className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          {items.slice(0, 10).map((item) => (
            <li key={item.id} className="w-[4.75rem] shrink-0">
              <Link to={`/${kind}/${item.id}`} className="pressable flex flex-col items-center gap-1.5 text-center">
                <span className="grid h-16 w-16 place-items-center overflow-hidden rounded-2xl list-group">
                  <Thumb src={item.logo} altSrc={item.altLogo} name={item.name} kind={kind} />
                </span>
                <span className="w-full truncate text-xs font-medium">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="list-group">
          <ListRow icon={Plus} tint="green" label={findLabel} description={emptyText} to="/search" />
        </div>
      )}
    </section>
  )
}

/** Full lists with a one-tap "Unfollow" on every row. */
export default function ProfileFollowing({ teams, players }) {
  const { t } = useLanguage()
  const { refresh } = useAuth()
  const toast = useToast()
  const [removed, setRemoved] = useState(() => new Set())

  const unfollow = async (kind, item) => {
    const key = `${kind}:${item.id}`
    setRemoved((set) => new Set(set).add(key))
    try {
      await (kind === 'team' ? api.unfollowTeam(item.id) : api.unfollowPlayer(item.id))
      toast.success(t(kind === 'team' ? 'follow.unfollowedTeam' : 'follow.unfollowedPlayer', { name: item.name }))
      refresh().catch(() => {})
    } catch (error) {
      setRemoved((set) => { const next = new Set(set); next.delete(key); return next })
      toast.error(friendlyMessage(error, t('follow.failed')))
    }
  }

  const render = (kind, items, emptyKey, findKey, title) => {
    const visible = items.filter((item) => !removed.has(`${kind}:${item.id}`))
    return (
      <ListGroup title={`${title} · ${visible.length}`}>
        {visible.map((item) => (
          <ListRow
            key={item.id}
            to={`/${kind}/${item.id}`}
            leading={<Thumb src={item.logo} altSrc={item.altLogo} name={item.name} kind={kind} />}
            label={item.name}
            description={item.sub}
            chevron={false}
            trailing={
              <button
                type="button"
                onClick={(event) => { event.preventDefault(); event.stopPropagation(); unfollow(kind, item) }}
                aria-label={t('profilex.unfollowAria', { name: item.name })}
                className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-white/[.07] px-3 text-xs font-semibold text-[var(--color-muted)] transition hover:bg-red-500/15 hover:text-[var(--color-red)]"
              >
                {t('profilex.unfollow')}
              </button>
            }
          />
        ))}
        {visible.length === 0 && <ListRow label={t(emptyKey)} chevron={false} />}
        <ListRow icon={Plus} tint="green" label={t(findKey)} to="/search" />
      </ListGroup>
    )
  }

  return (
    <div className="space-y-6">
      {render('team', teams, 'profilex.emptyTeams', 'profile.findTeams', t('profilex.teamsTitle'))}
      {render('player', players, 'profilex.emptyPlayers', 'profile.findPlayers', t('profilex.playersTitle'))}
    </div>
  )
}

export { teamView, playerView }
