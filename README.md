# Fotility — Football Live Scores & Fan Platform

Fotility is a full-stack football (soccer) web application that delivers live
match scores, fixtures, league tables, team and player profiles, search, and
fan features such as following teams/players, daily challenges, XP/badges,
themes, and predictions. It has a Persian/English interface, dedicated
desktop and mobile layouts, and real-time updates over WebSockets.

The project is split into a Node.js/Express backend and a React/Vite frontend.

## Features

- **Live matches & fixtures** — today's matches, matches by date, live scores
  and detailed match pages (events, lineups, stats, tables).
- **Leagues, teams & players** — league listings/details, team and player
  pages, and follow/unfollow support for authenticated users.
- **Search** — fast search across leagues, teams, players and matches.
- **Real-time updates** — Socket.IO namespaces for match details, live
  matches, home live feed and user profile/session events.
- **Background synchronization** — scheduled cron jobs fetch and refresh
  leagues, live matches, match details, teams and players from FotMob, with
  Redis caching and pub/sub for live updates.
- **Authentication & accounts** — JWT + HTTP-only cookie sessions, email
  verification, password reset, session management, profile avatars, and
  role-based access (`user`, `premium`, `admin`).
- **Gamification** — daily challenges, activities, XP and badges.
- **Themes & analytics** — custom themes and visitor analytics.
- **Frontend** — React 19, Vite 6, Tailwind CSS 4, Framer Motion, GSAP,
  Socket.IO client, bilingual UI (fa/en), and PWA assets.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Backend | Node.js (ESM), Express 5, Mongoose (MongoDB), Redis, Socket.IO, Joi, JWT, Axios, Cheerio, Nodemailer, Pino, node-cron |
| Frontend | React 19, React Router 7, Vite 6, Tailwind CSS 4, Framer Motion, GSAP, Socket.IO client |
| Infra | Docker, Docker Compose (MongoDB + app), Redis |

## Project Structure

```text
.
├── backend/
│   ├── app.js                 # Express app setup
│   ├── server.js              # HTTP/Socket.IO server bootstrap
│   ├── src/
│   │   ├── config/            # Env validation (Joi), DB, logger, mail
│   │   ├── core/              # Middleware, errors, utilities
│   │   ├── integrations/      # FotMob API client and services
│   │   ├── jobs/              # Scheduled sync jobs
│   │   ├── modules/           # Feature modules (auth, matches, teams, ...)
│   │   ├── redis/             # Redis client, cache and pub/sub subscribers
│   │   ├── routers/           # API router registration
│   │   ├── templates/         # Email templates
│   │   └── websocket/         # Socket.IO setup and events
│   ├── .env.example           # Environment template
│   └── public/                # Generated frontend build output (ignored)
├── frontend/
│   ├── src/                   # React source (pages, mobile, hooks, services)
│   ├── public/                # Static source assets (icons, fonts)
│   ├── .env.example           # Frontend environment template
│   └── vite.config.js
├── Dockerfile
├── compose.yaml
└── README.md
```

> `backend/public/` is build output copied from `frontend/dist` during the
> Docker build (and used by Express to serve the SPA). It is generated and is
> not tracked in Git.

## Requirements

- Node.js 22+ (the Docker image uses Node 26)
- MongoDB (local instance or remote URI)
- Redis (local instance or remote URL)
- npm

## Installation & Local Development

### 1. Clone and install dependencies

```bash
git clone <repository-url>
cd futbol_v1
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure environment variables

Copy the example files and fill in the values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Backend (`backend/.env`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | yes | — | `development` or `production` |
| `PORT` | no | `3000` | Backend HTTP port |
| `DATABASE_URI` | yes | — | MongoDB connection URI |
| `SECRET_KEY` | yes | — | JWT signing secret |
| `JWT_EXPIRES` | no | `30` | JWT/session lifetime (e.g. `70d`) |
| `HEALTH_API_KEY` | yes | — | API key for the health endpoint |
| `CLIENT_URL` | no | `http://localhost:3000/` | Public client URL used in email links |
| `CORS_ORIGINS` | no | `CLIENT_URL` | Comma-separated list of allowed CORS origins |
| `MAIL_HOST` | no | — | SMTP host |
| `MAIL_PORT` | no | — | SMTP port |
| `MAIL_USER` | no | — | SMTP username |
| `MAIL_PASS` | no | — | SMTP password |
| `MAX_SESSIONS` | no | `8` | Max active sessions per user |
| `REDIS_URL` | no | `redis://localhost:6379` | Redis connection URL |
| `FOTMOB_COOKIE` | no | empty | Cookie header sent to FotMob API requests |

All environment variables are validated at startup with **Joi**
(`backend/src/config/config.js`). If a required variable is missing or invalid,
the server exits with a configuration validation error.

Frontend (`frontend/.env`):

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | Backend API base URL |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:3000` | Vite dev proxy target for `/api` |
| `VITE_SITE_ORIGIN` | `https://fotility.ir` | Canonical public URL used for SEO links |

### 3. Start services

Make sure MongoDB and Redis are running locally (or point the env vars to
remote instances), then:

```bash
# Backend (development, auto-reload)
npm run dev --prefix backend

# Frontend dev server (in another terminal)
npm run dev --prefix frontend
```

Default URLs:

- Backend API: `http://localhost:3000/api/v1`
- Frontend dev server: `http://localhost:5173`
- Health check: `http://localhost:3000/api/v1/health`

### Production build (manual)

```bash
npm run build --prefix frontend
# copy frontend/dist into backend/public, then:
NODE_ENV=production npm start --prefix backend
```

### Docker Compose

```bash
cp backend/.env.example backend/.env   # edit values first
docker compose up --build
```

The Dockerfile builds the frontend and copies `frontend/dist` to
`backend/public`, then runs the backend. `compose.yaml` starts MongoDB and the
application (the app reads `backend/.env`). Redis must be reachable via
`REDIS_URL` (for example a separate container or external service).

## How the FotMob Cookie Works

All external football data comes from the FotMob API through
`backend/src/integrations/fotmob/client.js`. FotMob expects two kinds of
request credentials:

1. **`Cookie` header** — captured from a browser session on
   `https://www.fotmob.com` (it typically contains `u:location`, `g_state`
   and `turnstile_verified`).
2. **`X-Mas` header** — a short-lived signed token generated dynamically for
   every request by `backend/src/integrations/fotmob/token.js`, bound to the
   exact request path and query string.

### Cookie configuration

The cookie is **never hardcoded** in source code. It is provided through the
`FOTMOB_COOKIE` environment variable:

```dotenv
FOTMOB_COOKIE='u:location=...; g_state=...; turnstile_verified=...'
```

Flow:

1. `backend/src/config/config.js` loads `backend/.env` with `dotenv` and
   validates `FOTMOB_COOKIE` with Joi (string, optional/empty allowed).
2. The validated value is exposed as `config.fotmob.cookie`.
3. `backend/src/integrations/fotmob/client.js` reads
   `config.fotmob.cookie` and sets the axios `Cookie` header on every FotMob
   request (the header is omitted when the value is empty).

### Keeping it secret

- `backend/.env` (and all `.env` files except `.env.example`) is ignored by
  Git. **Never commit the real cookie or any other secret.**
- To obtain or refresh the cookie, open `https://www.fotmob.com` in a browser,
  log in/complete the Turnstile challenge if needed, open DevTools → Network,
  select a request to `www.fotmob.com/api/...`, copy the full `Cookie` request
  header value, and paste it into `FOTMOB_COOKIE` in `backend/.env`.
- If FotMob starts returning 401/403 responses, the cookie has likely expired
  or been invalidated — repeat the steps above and restart the backend.
- The `X-Mas` token is handled automatically, including a one-time retry with
  clock-skew correction when FotMob responds with
  `x-mas-rejected: code-expired`; it does not require manual configuration.

## API Overview

All REST endpoints are prefixed with `/api/v1`:

- `/auth` — register, login, logout, change/forgot/reset password, verify email
- `/matches` — today, live, by date, match detail, predictions
- `/leagues` — league list and league details
- `/teams`, `/player` — team/player details and follow/unfollow
- `/search` — search across football entities
- `/challenge` — daily challenges and activities (authenticated)
- `/user` — profile, sessions, themes, admin user management
- `/themes` — custom themes
- `/analytics` — visitor analytics
- `/health` — liveness and dependency health checks
- `/sync` — admin-only manual synchronization triggers

## Testing

```bash
npm test --prefix backend
```

Continuous integration (`.github/workflows/ci.yml`) runs the backend tests and
a frontend production build on every push and pull request to `main`. Built
output (`backend/public`, `frontend/dist`) is ignored by Git and generated by
the build/deployment process.

## Notes

- Authentication supports both an HTTP-only cookie session and a bearer token
  (`Authorization: Bearer <token>`).
- Write/update endpoints use Redis-backed rate limiting and caching.
- Live match data is synchronized periodically and published to Redis, then
  pushed to subscribed Socket.IO rooms.

## Disclaimer

Fotility is an unofficial fan project and is not affiliated with, endorsed by,
or sponsored by FotMob or any football league, club, or competition. Match
data, team/player names, logos and images are fetched from third-party sources
and remain the property of their respective owners. The project is provided
for educational and personal use only; when deploying or reusing it, you are
responsible for complying with the terms of service of any third-party data
source and for removing or replacing any third-party branding if required.
The software is provided "as is", without warranty of any kind.

## License

This project is licensed under the [MIT License](LICENSE).
