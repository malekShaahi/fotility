# API setup

Set `VITE_API_BASE_URL` in `.env` (see `.env.example`) to the API v1 root. The app sends every API request with `credentials: 'include'`. After login it also saves any `token` or `accessToken` in local storage and sends it as `Authorization: Bearer …`, accommodating the collection's mixed cookie/bearer authentication.

No API keys or service-role secrets belong in the frontend. Start with `npm install` and `npm run dev`. The API must allow the frontend origin and credentialed CORS when it is on another origin.
