import { FiHome, FiCalendar, FiLayers, FiUser } from 'react-icons/fi'
import { HiOutlineSignal } from 'react-icons/hi2'

// Search lives only in the header (TopBar) now — no separate nav entry for it.
export const navItems = [
  { to: '/', label: 'Home', icon: FiHome },
  { to: '/live', label: 'Live', icon: HiOutlineSignal },
  { to: '/matches', label: 'Matches', icon: FiCalendar },
  { to: '/leagues', label: 'Leagues', icon: FiLayers },
  { to: '/profile', label: 'Profile', icon: FiUser },
]
