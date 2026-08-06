import { Home, Calendar, Layers, User, Radio } from 'lucide-react'

// Search lives only in the header (TopBar) now — no separate nav entry for it.
export const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Radio },
  { to: '/matches', label: 'Matches', icon: Calendar },
  { to: '/leagues', label: 'Leagues', icon: Layers },
  { to: '/profile', label: 'Profile', icon: User },
]
