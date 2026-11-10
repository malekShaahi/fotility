import { SoccerBall as Ball } from '@/components/ui/icons'

export function SoccerBall({ size = 24, ...p }) {
  return <Ball width={size} height={size} {...p} />
}

/** Fotility "F" mark — bold italic F with speed bars, brand green. */
export function FLogo({ size = 28, className = '' }) {
  return (
    <svg width={size * 1.25} height={size} viewBox="0 0 50 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="m-flogo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4DE07F" />
          <stop offset="1" stopColor="#14A84A" />
        </linearGradient>
      </defs>
      <path d="M14 2h33l-4 7H22.5l-1.6 5.5H40l-3.6 6.5H19.4L15 38H4.8L14 2Z" fill="url(#m-flogo)" />
      <path d="M2 14h9l-1.6 3H.4L2 14Z" fill="#20C85A" opacity=".75" />
      <path d="M0 22h8l-1.6 3H-1.6L0 22Z" fill="#20C85A" opacity=".5" />
    </svg>
  )
}

const base = {
  xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}
const mk = (children) => function Icon({ size = 24, ...p }) {
  return <svg {...base} width={size} height={size} {...p}>{children}</svg>
}

export const IHome = mk(<><path d="M3.5 10.8 12 3.5l8.5 7.3" /><path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9.5" /></>)
export const IStar = mk(<path d="m12 3.2 2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9L12 3.2Z" />)
export const IStarFill = (p) => <IStar {...p} fill="currentColor" />
export const ITrophy = mk(<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11" /><path d="M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z" /></>)
export const IBell = mk(<><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15l1.5-2Z" /><path d="M10 21h4" /></>)
export const IUser = mk(<><circle cx="12" cy="8.5" r="3.6" /><path d="M4.8 20.5c.8-3.7 3.7-5.6 7.2-5.6s6.4 1.9 7.2 5.6" /></>)
export const IPlus = mk(<path d="M12 5v14M5 12h14" />)
export const ISearch = mk(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>)
export const IBack = mk(<path d="m9 5 7 7-7 7" />)   // points to the end side; flip in LTR via .rtl-flip
export const IChevron = mk(<path d="m15 5-7 7 7 7" />)
export const IBolt = mk(<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6l1-8Z" />)
export const ICalendar = mk(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>)
export const IChart = mk(<><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></>)
export const ITrend = mk(<><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>)
export const IUsers = mk(<><circle cx="9" cy="8.5" r="3.2" /><path d="M2.8 20c.6-3.2 3-4.9 6.2-4.9s5.6 1.7 6.2 4.9" /><path d="M16 5.6a3.2 3.2 0 0 1 0 5.8M18.2 15.4c1.8.7 3 2.2 3.4 4.6" /></>)
export const IShirt = mk(<path d="m8 3.5-5 3 2 4 2.5-1V20.5h9V9.5l2.5 1 2-4-5-3a4 4 0 0 1-8 0Z" />)
export const IRepeat = mk(<><path d="M17 3.5 20.5 7 17 10.5" /><path d="M3.5 12V10a3 3 0 0 1 3-3h14" /><path d="M7 20.5 3.5 17 7 13.5" /><path d="M20.5 12v2a3 3 0 0 1-3 3h-14" /></>)
export const IX = mk(<path d="M6 6l12 12M18 6 6 18" />)
export const ICheck = mk(<path d="m5 12.5 4.5 4.5L19 7.5" />)
export const IMap = mk(<><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>)
export const IClock = mk(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)
export const IGlobe = mk(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.7 4 5.7 4 9s-1.3 6.3-4 9c-2.7-2.7-4-5.7-4-9s1.3-6.3 4-9Z" /></>)
export const IFlag = mk(<><path d="M5 21V4" /><path d="M5 4.5h12l-2.5 4 2.5 4H5" /></>)
export const IWhistle = mk(<><circle cx="9" cy="14" r="5.5" /><path d="M14 10.5 21 6M9 11v3h3" /></>)
export const ICardIcon = ({ size = 14, color = '#F5B942', ...p }) => (
  <svg width={size} height={size * 1.3} viewBox="0 0 12 16" aria-hidden="true" {...p}><rect x="1" y="1" width="10" height="14" rx="2" fill={color} /></svg>
)
export const ILock = mk(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>)
export const IShare = mk(<><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" /><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" /></>)
