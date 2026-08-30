/**
 * Return the localised name for an entity (team or player).
 *
 * - If the requested language is 'fa' and `entity.nameFa` is a truthy
 *   non-empty string, that value is returned.
 * - Otherwise falls back to `entity.name`.
 * - Gracefully handles null / undefined entity by returning an empty string.
 *
 * @param {{ name?: string, nameFa?: string } | null | undefined} entity
 * @param {'en' | 'fa'} language
 * @returns {string}
 */
export function getLocalizedName(entity, language) {
  if (!entity) return '';
  if (language === 'fa' && entity.nameFa) {
    return entity.nameFa;
  }
  return entity.name ?? '';
}

export default getLocalizedName;
