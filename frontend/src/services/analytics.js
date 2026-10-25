import { api } from '@/services/api'

/**
 * Anonymous unique-visitor tracking.
 *
 *  - Every new client gets a UUID, kept in localStorage AND a cookie (so it
 *    survives if one of the two is cleared or unavailable).
 *  - `page_view` is sent to POST /analytics/events on the first visit and then
 *    again whenever the visitor comes back after 24 hours.
 *  - The "last sent" time is only stored after the backend accepted the event,
 *    so a failed request is retried on the next load.
 */

const VISITOR_KEY = 'fotility.visitorId'
const LAST_SENT_KEY = 'fotility.visitorLastSent'
const VISITOR_COOKIE = 'fotility_visitor_id'
const SENT_COOKIE = 'fotility_visitor_sent' // lives exactly 24h → its presence means "already counted today"
const DAY_MS = 24 * 60 * 60 * 1000
const YEAR_S = 60 * 60 * 24 * 365
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BOT_RE = /bot|crawl|spider|slurp|googlebot|bingbot|yandex|baidu|duckduck|lighthouse|headless/i

const readStorage = (key) => {
  try { return window.localStorage.getItem(key) } catch { return null }
}
const writeStorage = (key, value) => {
  try { window.localStorage.setItem(key, value) } catch { /* storage unavailable (private mode) */ }
}
const readCookie = (name) => {
  try {
    const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`))
    return match ? decodeURIComponent(match.slice(name.length + 1)) : null
  } catch { return null }
}
const writeCookie = (name, value, maxAgeSeconds) => {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secure}`
  } catch { /* cookies disabled */ }
}

const generateUuid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`
}

/** Returns the visitor's UUID, creating and persisting it (localStorage + cookie) on first visit. */
export function getVisitorId() {
  let id = readStorage(VISITOR_KEY)
  if (!id || !UUID_RE.test(id)) id = readCookie(VISITOR_COOKIE)
  if (!id || !UUID_RE.test(id)) id = generateUuid()
  // Re-write both every time: refreshes the cookie lifetime and heals a cleared copy.
  writeStorage(VISITOR_KEY, id)
  writeCookie(VISITOR_COOKIE, id, YEAR_S)
  return id
}

const wasSentWithinDay = () => {
  const last = Number(readStorage(LAST_SENT_KEY))
  if (Number.isFinite(last) && last > 0) {
    const age = Date.now() - last
    return age >= 0 && age < DAY_MS
  }
  return readCookie(SENT_COOKIE) !== null
}

const markSent = () => {
  writeStorage(LAST_SENT_KEY, String(Date.now()))
  writeCookie(SENT_COOKIE, '1', DAY_MS / 1000)
}

let inFlight = false

/** Reports this visitor to the backend if they haven't been counted in the last 24 hours. */
export async function trackVisitor() {
  if (typeof window === 'undefined' || inFlight) return
  if (BOT_RE.test(navigator.userAgent || '') || navigator.webdriver) return
  const visitorId = getVisitorId()
  if (wasSentWithinDay()) return
  inFlight = true
  try {
    await api.trackEvent({ visitorId, event: 'page_view' })
    markSent()
  } catch { /* analytics must never affect the app; it retries on the next load */ } finally {
    inFlight = false
  }
}
