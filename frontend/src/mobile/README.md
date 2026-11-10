# Fotility mobile layer (phones, < 1024px)

Separate phone views — the desktop UI is untouched.

- `MobileShell.jsx` — app shell + fixed 4-tab bottom nav (خانه / بازی‌ها / تیم‌های من / رقابت‌ها). Pages without their own header get a generic one.
- `mobile.css` — design tokens (scoped to `.m-app`). Also remaps the legacy `--color-*` tokens so Profile / Player / Search / Auth / Challenges inherit the new look.
- `ui.jsx`, `icons.jsx`, `util.js`, `hooks.js` — shared primitives, data hooks (live socket, followed-team summaries).
- `pages/` — MHome, MMatches, MLive, MMyTeams (new route `/my-teams`), MLeagues, MLeagueDetails, MTeamDetails, MMatchDetails.
- Routing switch lives in `App.jsx` (`pick(Desktop, Mobile)`) and `AppShell.jsx`.
- Strings: `mobile.*` namespace in `i18n/fa.js` and `i18n/en.js`.
- Only change to existing page code: `export` added to `mergeMatchDetail` in `pages/MatchDetails.jsx`.

## Update — hero slider, pitch lineups, player page, auth fix
- `HeroSlider.jsx` — big home header: live matches, else not-started ones with a "starts in N h" countdown (swipe + autoplay). Data: `useHeroUpcoming` in `hooks.js`.
- `.m-hero-dark.has-photo` uses ONE stadium image for every header (`public/img/stadium.webp`, 16 KB).
- `MLineups.jsx` — both XIs on one compact pitch (FotMob photos, ratings, sub minutes); used by the match page Lineups tab.
- `pages/MPlayerDetails.jsx` — phone player page (route `/player/:id`). Only real API data: season stats, last-5 rating form, position map, last match, info, career. No heat map (API has none).
- Auth: an HTML answer from `/user/me` is treated as "not signed in" (`services/api.js`), and `loggedIn` now follows the real user object (`context/AuthContext.jsx`).
- `MLiveCard.jsx` — "Live Match" block for the match page Summary tab (latest event banner that flashes on change, added time/VAR chips, live stat bars, last 5 events), plus `EventTally` (cards/subs per team) and `MotmCard` (best-rated player). All derived from data the page already has.
- `api.me()` tries `/user/me`, `/me`, `/auth/me` and uses the first that answers JSON.
