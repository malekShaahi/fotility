// Icon + color lookup for the Match Details "Facts" tab.
// Keyed by a semantic `kind` string assigned in matchDetailMapper.js.
// Unknown kinds fall back to a generic icon so new backend facts never
// break rendering — no exhaustive/hardcoded list is required to add a card.
import {
  FiMapPin, FiFlag, FiUsers, FiCloud, FiThermometer, FiWind, FiClock,
  FiAward, FiTag, FiMonitor, FiTarget, FiRepeat, FiActivity, FiTrendingUp,
  FiShield, FiGrid, FiUser, FiStar, FiPieChart, FiCrosshair, FiAlertTriangle,
  FiZap, FiPause, FiArrowUpRight, FiLifeBuoy,
} from 'react-icons/fi'
import { GiSoccerBall } from 'react-icons/gi'
import { BsSquareFill } from 'react-icons/bs'

const FACT_ICONS = {
  // Match Information
  venue: { icon: FiMapPin, color: 'var(--color-cyan)' },
  referee: { icon: FiFlag, color: 'var(--color-amber)' },
  attendance: { icon: FiUsers, color: 'var(--color-electric)' },
  competition: { icon: FiAward, color: 'var(--color-violet)' },
  round: { icon: FiTag, color: 'var(--color-violet)' },
  kickoff: { icon: FiClock, color: 'var(--color-emerald)' },

  // Conditions
  weather: { icon: FiCloud, color: 'var(--color-muted)' },
  temperature: { icon: FiThermometer, color: 'var(--color-red)' },
  wind: { icon: FiWind, color: 'var(--color-cyan)' },

  // Live match
  var: { icon: FiMonitor, color: 'var(--color-violet)' },
  addedTime: { icon: FiClock, color: 'var(--color-amber)' },
  lastEvent: { icon: FiZap, color: 'var(--color-emerald)' },

  // Statistics
  possession: { icon: FiPieChart, color: 'var(--color-emerald)' },
  shots: { icon: FiTarget, color: 'var(--color-electric)' },
  shotsOnTarget: { icon: FiCrosshair, color: 'var(--color-emerald)' },
  corners: { icon: FiFlag, color: 'var(--color-cyan)' },
  offsides: { icon: FiAlertTriangle, color: 'var(--color-amber)' },
  fouls: { icon: FiShield, color: 'var(--color-red)' },
  xg: { icon: FiTrendingUp, color: 'var(--color-emerald)' },
  passAccuracy: { icon: FiActivity, color: 'var(--color-electric)' },
  longBalls: { icon: FiArrowUpRight, color: 'var(--color-electric)' },
  crosses: { icon: FiCrosshair, color: 'var(--color-cyan)' },
  clearances: { icon: FiShield, color: 'var(--color-electric)' },
  saves: { icon: FiLifeBuoy, color: 'var(--color-emerald)' },

  // Team information
  formation: { icon: FiGrid, color: 'var(--color-electric)' },
  coach: { icon: FiUser, color: 'var(--color-muted)' },
  captain: { icon: FiStar, color: 'var(--color-amber)' },
  potm: { icon: FiAward, color: 'var(--color-emerald)' },

  // Event feed
  goal: { icon: GiSoccerBall, color: 'var(--color-emerald)' },
  penaltyGoal: { icon: GiSoccerBall, color: 'var(--color-emerald)' },
  ownGoal: { icon: GiSoccerBall, color: 'var(--color-red)' },
  redCard: { icon: BsSquareFill, color: 'var(--color-red)' },
  yellowCard: { icon: BsSquareFill, color: 'var(--color-amber)' },
  substitution: { icon: FiRepeat, color: 'var(--color-cyan)' },
  injury: { icon: FiActivity, color: 'var(--color-amber)' },
  penaltyMiss: { icon: FiTarget, color: 'var(--color-red)' },
  shootout: { icon: FiTarget, color: 'var(--color-amber)' },
  half: { icon: FiPause, color: 'var(--color-muted)' },

  default: { icon: FiZap, color: 'var(--color-muted)' },
}

export function getFactIcon(kind) {
  return FACT_ICONS[kind] || FACT_ICONS.default
}

export default getFactIcon
