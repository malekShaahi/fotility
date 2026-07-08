# Futbol

A premium football web app (React 19 + Vite + Tailwind CSS v4 + Framer Motion + React Router + React Icons), styled after FotMob/Sofascore/Apple Sports with a dark, glass, mesh-gradient aesthetic.

## Run it

```bash
npm install
npm run dev
```

Open the printed local URL. Best viewed at mobile widths (< 1024px) for the floating bottom nav, or wide desktop for the floating sidebar.

## What's built (Phase 1)

- **Design system** — `src/styles/index.css`: color tokens, glass/gradient-border utilities, noise texture, pulse/float/shimmer keyframes, reduced-motion support.
- **Navigation** — floating glass sidebar (desktop), floating blurred bottom nav with animated active pill (mobile), desktop top bar with search/notifications.
- **Loading screen** — rotating ball, progress bar, ambient glow, fades into the app.
- **Home** — hero banner for the live marquee match, live matches rail, featured leagues rail, AI insight card, today's matches grouped by league with sticky headers, news feed.
- **Live Matches** — league filter pills, animated live/other grouping, layout animations on filter change.
- **Match Details** — scoreboard with animated score, tabbed Overview / Stats / Lineups / Timeline, momentum chart (custom SVG, no chart lib), comparison stat bars, formation lineups, player ratings, win-probability widget.
- **Matches / Leagues / Search / Profile** — functional stub pages wired into routing so the whole nav works end to end; these are intentionally lighter and are the natural next phase to deepen.

All data is realistic mock data in `src/data/mockData.js`, shaped so it's straightforward to swap in a real football API later (e.g. replace the exports with fetch calls that return the same shape).

## Project structure

```
src/
 ├── assets/
 ├── components/
 │    ├── ui/          shared primitives: GlassCard, MatchCard, LiveBadge, TeamLogo…
 │    ├── layout/      Sidebar, BottomNav, TopBar, AppShell
 │    ├── sections/    Home page sections (Hero, LiveMatchesRail, News…)
 │    ├── match/        Match-detail-only pieces (Scoreboard, Timeline, Lineups…)
 │    └── animations/  LoadingScreen, PageTransition
 ├── hooks/             useCountUp, useMediaQuery
 ├── utils/             formatters, nav config
 ├── data/              mockData.js
 ├── pages/             route-level components
 ├── styles/            index.css (design tokens + global styles)
 ├── App.jsx
 └── main.jsx
```

## Not yet built (next phases)

- Deeper Matches page (date carousel, competitions filter)
- Full Leagues page (standings tables, top scorers)
- Team & player profile pages
- Real pull-to-refresh / swipe gesture layer, GSAP set pieces (goal net, confetti, stadium lights)
- Wiring a real data source in place of `src/data/mockData.js`

This was built in phases due to the size of the brief — say which of the above to tackle next and I'll keep building on this same foundation.
