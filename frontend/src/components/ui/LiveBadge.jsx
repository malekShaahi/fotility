export default function LiveBadge({ minute = 'LIVE', size = 'sm' }) {
  const small = size === 'sm'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium ${
        small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
      style={{
        background: 'rgba(255, 92, 114, 0.12)',
        color: 'var(--color-red)',
        border: '1px solid rgba(255, 92, 114, 0.25)',
      }}
    >
      <span
        className="rounded-full animate-pulse-ring"
        style={{
          width: small ? 5 : 6,
          height: small ? 5 : 6,
          background: 'var(--color-red)',
        }}
      />
      {minute}
    </span>
  )
}
