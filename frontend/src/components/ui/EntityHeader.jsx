import { useState } from 'react'
import { Shield, User } from 'lucide-react'

/**
 * Header for team / player pages.
 * A soft wash of the team colour fades into the normal surface — colour is an
 * accent, not a banner. `round` gives players a circular photo.
 */
export default function EntityHeader({ image, imageAlt = '', round = false, fallback = 'team', title, lines, action, tint, children }) {
  const [failed, setFailed] = useState(false)
  const Fallback = fallback === 'team' ? Shield : User
  return (
    <header
      className="list-group"
      style={tint ? { background: `linear-gradient(180deg, color-mix(in srgb, ${tint} var(--tint-mix, 26%), var(--color-surface)) 0%, var(--color-surface) 78%)` } : undefined}
    >
      <div className="flex items-center gap-4 px-5 pb-4 pt-5">
        <div className={`grid h-20 w-20 shrink-0 place-items-center overflow-hidden bg-white/10 ring-1 ring-white/10 sm:h-24 sm:w-24 ${round ? 'rounded-full' : 'rounded-[1.375rem]'}`}>
          {image && !failed ? (
            <img src={image} alt={imageAlt} onError={() => setFailed(true)} className={`h-full w-full ${round ? 'object-cover' : 'object-contain p-2'}`} />
          ) : (
            <Fallback className="h-9 w-9 text-[var(--color-muted)]" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[var(--color-muted)]">{lines}</div>
        </div>
      </div>
      {action && <div className="px-5 pb-4">{action}</div>}
      {children}
    </header>
  )
}
