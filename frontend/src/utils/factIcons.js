import {
  MapPin, Flag, Users, Cloud, Thermometer, Wind, Clock,
  Award, Tag, Monitor, Target, Repeat, Activity, TrendingUp,
  Shield, Grid3x3, User, Star, PieChart, Crosshair, TriangleAlert,
  Zap, Pause, ArrowUpRight, LifeBuoy,
} from 'lucide-react'
import { SoccerBall, RefereeCard } from '@/components/ui/icons'

const FACT_ICONS = {
  // Match Information
  venue: { icon: MapPin, color: 'var(--color-cyan)' },
  referee: { icon: Flag, color: 'var(--color-amber)' },
  attendance: { icon: Users, color: 'var(--color-electric)' },
  competition: { icon: Award, color: 'var(--color-violet)' },
  round: { icon: Tag, color: 'var(--color-violet)' },
  kickoff: { icon: Clock, color: 'var(--color-emerald)' },

  // Conditions
  weather: { icon: Cloud, color: 'var(--color-muted)' },
  temperature: { icon: Thermometer, color: 'var(--color-red)' },
  wind: { icon: Wind, color: 'var(--color-cyan)' },

  // Live match
  var: { icon: Monitor, color: 'var(--color-violet)' },
  addedTime: { icon: Clock, color: 'var(--color-amber)' },
  lastEvent: { icon: Zap, color: 'var(--color-emerald)' },

  // Statistics
  possession: { icon: PieChart, color: 'var(--color-emerald)' },
  shots: { icon: Target, color: 'var(--color-electric)' },
  shotsOnTarget: { icon: Crosshair, color: 'var(--color-emerald)' },
  corners: { icon: Flag, color: 'var(--color-cyan)' },
  offsides: { icon: TriangleAlert, color: 'var(--color-amber)' },
  fouls: { icon: Shield, color: 'var(--color-red)' },
  xg: { icon: TrendingUp, color: 'var(--color-emerald)' },
  passAccuracy: { icon: Activity, color: 'var(--color-electric)' },
  longBalls: { icon: ArrowUpRight, color: 'var(--color-electric)' },
  crosses: { icon: Crosshair, color: 'var(--color-cyan)' },
  clearances: { icon: Shield, color: 'var(--color-electric)' },
  saves: { icon: LifeBuoy, color: 'var(--color-emerald)' },

  // Team information
  formation: { icon: Grid3x3, color: 'var(--color-electric)' },
  coach: { icon: User, color: 'var(--color-muted)' },
  captain: { icon: Star, color: 'var(--color-amber)' },
  potm: { icon: Award, color: 'var(--color-emerald)' },

  // Event feed
  goal: { icon: SoccerBall, color: 'var(--color-emerald)' },
  penaltyGoal: { icon: SoccerBall, color: 'var(--color-emerald)' },
  ownGoal: { icon: SoccerBall, color: 'var(--color-red)' },
  redCard: { icon: RefereeCard, color: 'var(--color-red)' },
  yellowCard: { icon: RefereeCard, color: 'var(--color-amber)' },
  substitution: { icon: Repeat, color: 'var(--color-cyan)' },
  injury: { icon: Activity, color: 'var(--color-amber)' },
  penaltyMiss: { icon: Target, color: 'var(--color-red)' },
  shootout: { icon: Target, color: 'var(--color-amber)' },
  half: { icon: Pause, color: 'var(--color-muted)' },

  default: { icon: Zap, color: 'var(--color-muted)' },
}

export function getFactIcon(kind) {
  return FACT_ICONS[kind] || FACT_ICONS.default
}

export default getFactIcon
