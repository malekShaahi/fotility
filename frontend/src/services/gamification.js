import { sanitizeNumber } from '@/utils/formatters'

/**
 * Gamification data normalization.
 *
 * Consumes two backend endpoints:
 *
 *   GET /challenge          → { status, challenges: [{ _id, type, target, rewardXp, date }] }
 *   GET /challenge/me       → { status, userChallenges: [{ completed, challengeId: { type, target, rewardXp }, progress }] }
 *
 * And optionally an auth user object from GET /user/me that may carry xp / level.
 *
 * Always produces one flat structure for the UI:
 *
 *   { level, xp, nextLevelXp, progress, missions[] }
 *
 * Level / XP are never recomputed on the frontend; the backend stays the
 * source of truth.  This layer only derives the presentation percentage for
 * the progress bar when the backend supplies nextLevelXp.
 */

const clampPercent = (value) => Math.min(100, Math.max(0, sanitizeNumber(value, 0)))

/** Strip common envelope wrappers ({ status, result }, { data }) if present. */
export const unwrap = (response) => {
  if (!response || typeof response !== 'object') return {}
  if (response.result && typeof response.result === 'object') return response.result
  if (response.data && typeof response.data === 'object') return response.data
  return response
}

/** First finite number among candidates, else undefined. */
const pickNumber = (candidates) => {
  for (const candidate of candidates) {
    const n = Number(candidate)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

/* ── Challenge type → human-readable title ────────────────────────────── */

export const CHALLENGE_TYPE_LABELS = {
  player_view: 'Explore Players',
  team_view: 'Explore Teams',
  match_view: 'Explore Matches',
}

/* ── Array extraction ─────────────────────────────────────────────────── */

const MISSION_ARRAY_KEYS = [
  'userChallenges',  // GET /me/challenges
  'missions',
  'challenges',      // GET /challenges
  'challengeList',
  'dailyChallenges',
  'items',
  'list',
]

/** Pull the mission/challenge array out of a payload regardless of key name. */
const extractMissionArray = (payload) => {
  if (!payload || typeof payload !== 'object') return []
  if (Array.isArray(payload)) return payload
  for (const key of MISSION_ARRAY_KEYS) {
    const value = payload[key]
    if (Array.isArray(value)) return value
  }
  return []
}

/* ── ID / nested-object helpers ──────────────────────────────────────── */

/**
 * Resolve a mission/challenge ID.
 * Handles `challengeId` being either a plain string or an embedded object
 * (the backend is inconsistent — /me/challenges nests the definition).
 */
const missionId = (mission) => {
  if (mission?.challenge && typeof mission.challenge === 'object') {
    return mission.challenge.id ?? mission.challenge._id ?? null
  }
  const cid = mission?.challengeId
  if (cid && typeof cid === 'object') return cid.id ?? cid._id ?? null
  return mission?.id ?? mission?._id ?? (typeof cid === 'string' ? cid : null)
}

/** Extract the nested challenge definition from a status entry. */
const challengeFrom = (mission) => {
  if (mission?.challenge && typeof mission.challenge === 'object') return mission.challenge
  if (mission?.challengeId && typeof mission.challengeId === 'object') return mission.challengeId
  return null
}

/* ── Normalization ──────────────────────────────────────────────────── */

export function normalizeGamification({ statusResponse, todayResponse, authUser }) {
  const status = unwrap(statusResponse)
  const today = unwrap(todayResponse)
  const user = authUser && typeof authUser === 'object' ? authUser : {}

  /* ── Level / XP ──────────────────────────────────────────────────── */
  const levelData = status.levelData ?? {}
  const xp = pickNumber([status.xp, status.totalXp, levelData.xp, today.xp, user.xp]) ?? 0
  const level = pickNumber([status.level, levelData.level, today.level, user.level]) ?? 1
  const nextLevelXp = pickNumber([
    status.nextLevelXp, status.nextXp, status.nextLevel, status.xpToNext,
    levelData.nextLevelXp, levelData.nextXp,
    today.nextLevelXp, today.nextXp,
    user.nextLevelXp, user.xpToNext,
  ])
  const rawProgress = pickNumber([status.progress, status.levelProgress, levelData.progress])

  let progress = null
  if (rawProgress !== undefined) progress = clampPercent(rawProgress)
  else if (nextLevelXp !== undefined && nextLevelXp > 0) progress = clampPercent((xp / nextLevelXp) * 100)

  /* ── Build definition maps ─────────────────────────────────────────── */

  // Map by ID (primary) and by type (fallback for when IDs aren't available)
  const definitionsById = new Map()
  const definitionsByType = new Map()

  for (const def of extractMissionArray(today)) {
    const id = missionId(def)
    const type = def?.type
    if (id != null) definitionsById.set(String(id), def)
    if (type) definitionsByType.set(type, def)
  }

  /* ── Build status maps ────────────────────────────────────────────── */

  const statusById = new Map()
  const statusByType = new Map()

  for (const entry of extractMissionArray(status)) {
    const id = missionId(entry)
    const nested = challengeFrom(entry)
    const type = nested?.type || entry?.type
    if (id != null) statusById.set(String(id), entry)
    if (type) statusByType.set(type, entry)
  }

  /* ── Merge definitions + status into missions ──────────────────────── */

  const missions = []

  // 1. Start with every daily definition so unstarted challenges still appear.
  for (const def of extractMissionArray(today)) {
    const defId = missionId(def)
    const defType = def?.type

    // Try ID match first, fall back to type match.
    let statusEntry = null
    if (defId != null) statusEntry = statusById.get(String(defId))
    if (!statusEntry && defType) statusEntry = statusByType.get(defType)

    const nested = challengeFrom(statusEntry)

    const target = sanitizeNumber(
      statusEntry?.target ?? nested?.target ?? def?.target ?? def?.targetValue, 0,
    )
    const rawProgressValue = sanitizeNumber(
      statusEntry?.progress ?? statusEntry?.current ?? statusEntry?.count, 0,
    )
    const reward = sanitizeNumber(
      statusEntry?.reward ?? statusEntry?.xpReward ?? statusEntry?.rewardXp ??
      nested?.reward ?? nested?.rewardXp ??
      def?.reward ?? def?.xpReward ?? def?.rewardXp, 0,
    )
    const completed = Boolean(
      statusEntry?.completed ?? statusEntry?.done ?? statusEntry?.claimed ??
      (target > 0 && rawProgressValue >= target),
    )
    const title = String(
      statusEntry?.title || statusEntry?.name || statusEntry?.challengeTitle ||
      nested?.title || nested?.name ||
      def?.title || def?.name ||
      CHALLENGE_TYPE_LABELS[defType] ||
      'Mission',
    ).trim()

    missions.push({
      id: defId != null ? String(defId) : defType || null,
      title,
      description: statusEntry?.description || def?.description || '',
      progress: target > 0 ? Math.min(target, Math.max(0, rawProgressValue)) : 0,
      target,
      reward,
      completed,
      type: defType || null,
    })
  }

  // 2. Append any status entries that had no matching definition (edge case).
  const matchedIds = new Set(missions.map((m) => m.id).filter(Boolean))
  const matchedTypes = new Set(missions.map((m) => m.type).filter(Boolean))

  for (const entry of extractMissionArray(status)) {
    const entryId = missionId(entry)
    const nested = challengeFrom(entry)
    const entryType = nested?.type || entry?.type

    if ((entryId != null && matchedIds.has(String(entryId))) ||
        (entryType && matchedTypes.has(entryType))) continue

    const target = sanitizeNumber(entry?.target ?? nested?.target, 0)
    const rawProgressValue = sanitizeNumber(entry?.progress ?? entry?.current ?? entry?.count, 0)
    const reward = sanitizeNumber(
      entry?.reward ?? entry?.xpReward ?? entry?.rewardXp ?? nested?.reward ?? nested?.rewardXp, 0,
    )
    const completed = Boolean(entry?.completed ?? entry?.done ?? entry?.claimed)
    const title = String(
      entry?.title || entry?.name || entry?.challengeTitle ||
      nested?.title || nested?.name ||
      CHALLENGE_TYPE_LABELS[entryType] ||
      'Mission',
    ).trim()

    missions.push({
      id: entryId != null ? String(entryId) : entryType || null,
      title,
      description: entry?.description || '',
      progress: target > 0 ? Math.min(target, Math.max(0, rawProgressValue)) : 0,
      target,
      reward,
      completed,
      type: entryType || null,
    })
  }

  return {
    level: Math.max(1, Math.floor(sanitizeNumber(level, 1))),
    xp: Math.max(0, sanitizeNumber(xp, 0)),
    nextLevelXp: nextLevelXp != null ? Math.max(0, sanitizeNumber(nextLevelXp, 0)) : null,
    progress,
    missions,
  }
}

/**
 * Normalize the POST /activity response.
 *
 * The backend returns either:
 *   { status, sendResponse: { _id, challengeId, userId, progress, completed, … } }
 * or on challenge completion:
 *   { status, sendResponse: { xp, level, levelUp } }
 *
 * This extracts the relevant fields for the UI.
 */
export function normalizeActivityResponse(response) {
  if (!response || typeof response !== 'object') return null
  const data = unwrap(response)
  const sendResponse = data?.sendResponse ?? data
  if (!sendResponse || typeof sendResponse !== 'object') return null

  const xp = sendResponse.xp != null ? Number(sendResponse.xp) : undefined
  const level = sendResponse.level != null ? Number(sendResponse.level) : undefined
  const levelUp = Boolean(sendResponse.levelUp)

  return {
    xp: Number.isFinite(xp) ? xp : undefined,
    level: Number.isFinite(level) ? level : undefined,
    levelUp,
    challengeId: sendResponse.challengeId ?? null,
    progress: sendResponse.progress != null ? Number(sendResponse.progress) : undefined,
    completed: Boolean(sendResponse.completed),
  }
}

export default normalizeGamification
