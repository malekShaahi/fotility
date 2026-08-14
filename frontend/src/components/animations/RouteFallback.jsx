export default function RouteFallback() {
  return (
    <div
      className="flex min-h-[45vh] items-center justify-center py-20"
      role="status"
      aria-label="Loading page"
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-emerald)] border-t-transparent" />
    </div>
  )
}
