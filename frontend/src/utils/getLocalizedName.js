/**
 * Resolve the display name for a Team or Player entity given the active
 * language. Persian uses `nameFa` when present and non-empty, falling back
 * to `name`; every other language always uses `name`.
 *
 * Use this everywhere a Team/Player name is rendered instead of reading
 * `entity.name` directly, so a missing/empty `nameFa` never breaks the UI.
 *
 * @param {{ name?: string, nameFa?: string } | null | undefined} entity
 * @param {string} language - e.g. 'en' | 'fa'
 * @returns {string}
 */
export function getLocalizedName(entity, language) {
  if (!entity) return ''
  if (language === 'fa') {
    const fa = entity.nameFa
    if (fa && String(fa).trim()) return fa
  }
  return entity.name ?? ''
}

export default getLocalizedName
