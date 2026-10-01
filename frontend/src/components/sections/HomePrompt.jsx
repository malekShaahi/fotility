import { Link, useLocation } from 'react-router-dom'
import { Sparkles, Star } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'

/**
 * One gentle next step on Home, depending on who is looking:
 *  - signed out → why an account is worth it
 *  - signed in but following nothing → how to follow a team
 *  - otherwise nothing (no nagging)
 */
export default function HomePrompt() {
  const { loggedIn, loading, user } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()
  if (loading) return null

  if (!loggedIn) {
    return (
      <section className="mb-8" aria-labelledby="home-guest-title">
        <GlassCard tilt={false} className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--color-primary-a14)] text-[var(--color-emerald)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="home-guest-title" className="font-display text-lg font-semibold">{t('home.guestTitle')}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--color-muted)]">{t('home.guestBody')}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to="/register" className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-emerald)] px-5 text-sm font-semibold text-[#06070A] transition hover:brightness-110">
                  {t('home.guestCta')}
                </Link>
                <Link to="/login" state={{ from: location }} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-5 text-sm font-semibold transition hover:bg-white/5">
                  {t('auth.signIn')}
                </Link>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>
    )
  }

  const following = (Array.isArray(user?.teams) ? user.teams.length : 0) + (Array.isArray(user?.players) ? user.players.length : 0)
  if (following > 0) return null

  return (
    <section className="mb-8" aria-labelledby="home-follow-title">
      <GlassCard tilt={false} className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--color-primary-a14)] text-[var(--color-emerald)]">
            <Star className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="home-follow-title" className="font-display text-lg font-semibold">{t('home.followTitle')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-muted)]">{t('home.followBody')}</p>
            <Link to="/search" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[var(--color-emerald)] px-5 text-sm font-semibold text-[#06070A] transition hover:brightness-110">
              {t('home.followCta')}
            </Link>
          </div>
        </div>
      </GlassCard>
    </section>
  )
}
