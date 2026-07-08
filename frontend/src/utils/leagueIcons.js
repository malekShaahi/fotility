import { FaTrophy, FaStar, FaFutbol, FaGlobeAmericas } from 'react-icons/fa'

/**
 * Resolves a league (or the synthetic "All" pill) to an icon component.
 * Backend league names vary (World Cup, Champions League, domestic leagues…),
 * so this matches on keywords rather than a hardcoded id list.
 */
export function getLeagueIcon(name = '') {
  const n = name.toLowerCase()
  if (n === 'all') return FaGlobeAmericas
  if (n.includes('world cup')) return FaTrophy
  if (n.includes('champions') || n.includes('elite')) return FaStar
  return FaFutbol
}
