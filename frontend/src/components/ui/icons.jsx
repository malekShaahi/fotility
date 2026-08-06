/**
 * Custom brand icons used alongside the Lucide set.
 *
 * lucide-react has no football (soccer ball) or referee-card glyph, so these
 * two are hand-drawn in the exact same stroke style as Lucide (24px grid,
 * 2px stroke, round caps/joins, `currentColor`) to keep a single, consistent
 * icon system across the app.
 */

export function SoccerBall(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7.5 16 10.4 14.1 14.8H9.9L8 10.4Z" />
      <path d="M12 7.5V3.2" />
      <path d="M16 10.4l4.2-2.4" />
      <path d="M14.1 14.8l2.3 4.1" />
      <path d="M9.9 14.8 7.6 18.9" />
      <path d="M8 10.4 3.8 8" />
    </svg>
  )
}

export function RefereeCard(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <rect x="7" y="2" width="10" height="20" rx="2" />
    </svg>
  )
}
