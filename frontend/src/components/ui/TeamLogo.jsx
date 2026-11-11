import { memo, useEffect, useState } from 'react'
import { initials } from '@/utils/formatters'
import { smallLogoUrl } from '@/utils/images'

/**
 * Team logo with graceful fallback to initials.
 * Image is always centered (object-fit: contain; object-position: center)
 * and rendered as block to avoid inline-whitespace offset.
 */
function TeamLogo({ name, src, size = 28, className = '', eager = false }) {
  const [errored, setErrored] = useState(!src)
  const [useOriginal, setUseOriginal] = useState(false)
  const shownSrc = useOriginal ? src : smallLogoUrl(src, size)

  useEffect(() => {
    setErrored(!src)
    setUseOriginal(false)
  }, [src])

  if (errored) {
    return (
      <div
        className={`team-logo flex items-center justify-center rounded-full font-display font-semibold shrink-0 ${className}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          fontSize: size * 0.34,
          background: 'linear-gradient(135deg, var(--color-primary-a18), var(--color-secondary-a18))',
          color: 'var(--color-white)',
          border: '1px solid color-mix(in srgb, var(--color-white) 8%, transparent)',
        }}
      >
        {initials(name)}
      </div>
    )
  }

  return (
    <div
      className={`team-logo shrink-0 rounded-full flex items-center justify-center ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
      }}
    >
      <img
        src={shownSrc}
        alt={name || ''}
        width={size}
        height={size}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        className="rounded-full"
        style={{
          display: 'block',
          width: size,
          height: size,
          objectFit: 'contain',
          objectPosition: 'center',
        }}
        onError={() => { if (!useOriginal && shownSrc !== src) setUseOriginal(true); else setErrored(true) }}
      />
    </div>
  )
}

export default memo(TeamLogo)
