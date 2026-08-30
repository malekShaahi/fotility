import { Home, Calendar, Layers, Trophy, Radio } from 'lucide-react'

// Search lives only in the header (TopBar) now — no separate nav entry for it.
// Profile is accessed via the TopBar avatar only.
// `label` is an i18n key (nav.*) resolved with t() at render time, so the
// nav mirrors the active language instead of being baked in English.
export const navItems = [
  { to: '/', label: 'nav.home', icon: Home },
  { to: '/live', label: 'nav.live', icon: Radio },
  { to: '/matches', label: 'nav.matches', icon: Calendar },
  { to: '/leagues', label: 'nav.leagues', icon: Layers },
  { to: '/challenges', label: 'nav.challenges', icon: Trophy },
]
