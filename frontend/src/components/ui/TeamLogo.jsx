import { memo, useEffect, useState } from 'react'
import { initials } from '@/utils/formatters'

/**
 * Team logo with graceful fallback to initials.
 * Image is always centered (object-fit: contain; object-position: center)
 * and rendered as block to avoid inline-whitespace offset.
 */
function TeamLogo({ name, src, size = 28, className = '' }) {
  const [errored, setErrored] = useState(!src)

  useEffect(() => {
    setErrored(!src)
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
        src={src}
        alt={name || ''}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className="rounded-full"
        style={{
          display: 'block',
          width: size,
          height: size,
          objectFit: 'contain',
          objectPosition: 'center',
        }}
        onError={() => setErrored(true)}
      />
    </div>
  )
}

export default memo(TeamLogo)
