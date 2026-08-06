import { Trophy, Star, Globe2 } from 'lucide-react'
import { SoccerBall } from '@/components/ui/icons'

/**
 * Resolves a league (or the synthetic "All" pill) to an icon component.
 * Backend league names vary (World Cup, Champions League, domestic leagues…),
 * so this matches on keywords rather than a hardcoded id list.
 */
export function getLeagueIcon(name = '') {
  const n = name.toLowerCase()
  if (n === 'all') return Globe2
  if (n.includes('world cup')) return Trophy
  if (n.includes('champions') || n.includes('elite')) return Star
  return SoccerBall
}

export default getLeagueIcon
