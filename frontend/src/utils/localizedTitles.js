/**
 * Helpers for translating dynamic stat titles and fact titles that come from
 * the backend (which only provides English strings).
 *
 * `statTitleKey(stat)`  → returns the i18n key (`stat.{key}`) for a stat row,
 *   or `null` when no known key exists.
 * `factTitleKey(fact)`  → returns the i18n key (`fact.{kind}`) for a fact row,
 *   or `null` when no known kind exists.
 * `groupNameKey(name)`  → returns the i18n key (`match.{groupKey}`) for a
 *   fact group, or `null` for unknown group names.
 *
 * Components use these helpers to look up the localized title via `t()` and
 * fall back to the original backend string when no translation is found.
 */

// Map backend stat key → i18n key suffix (the part after "stat.").
// Keep in sync with `stat.*` keys in i18n/en.js and i18n/fa.js.
const STAT_KEYS = new Set([
  'BallPossesion',
  'expected_goals',
  'total_shots',
  'ShotsOnTarget',
  'corners',
  'fouls',
  'accurate_passes',
  'Offsides',
  'long_balls_accurate',
  'accurate_crosses',
  'clearances',
  'keeper_saves',
  'DangerousAttack',
  'Pressure',
  'Momentum',
  'BallInPlay',
  'PossessionPhase',
  'expected_goals_needs',
  'big_chances',
  'big_chances_missed',
  'shots_inside_box',
  'shots_outside_box',
  'hits_woodwork',
  'counter_attacks',
  'tackles',
  'interceptions',
  'blocks',
  'dribbles',
  'possession_won_att_3rd',
  'passes_final_3rd',
  'expected_goals_against',
  // Additional backend keys — keep in sync with stat.* in i18n/en.js + fa.js
  'yellowCards',
  'redCards',
  'total_passes',
  'pass_accuracy',
  'aerials_won',
  'ground_duels_won',
  'total_duels_won',
  'ball_safe',
  'total_tackles',
  'total_clearances',
  'total_crosses',
  'total_long_balls',
  'goalkeeper_saves',
  'total_corners',
  'total_fouls',
  'total_offsides',
  'ball_possession',
  'attacks',
  'total_attacks',
  'shots_blocked',
  'total_shots_on_target',
  'total_shots_off_target',
  'ShotOffTarget',
  'ShotBlocked',
  'GoalKicks',
  'ThrowIns',
  'FreKicks',
  'Tackles',
  'BallRecoveries',
  'Clearances',
  'Passes',
  'TotalPasses',
  'PassAccuracy',
  'AccuratePasses',
  'CrossAccuracy',
  'Crosses',
  'LongBalls',
  'LongBallAccuracy',
  'Dribbles',
  'DribblesSuccess',
  'AerialsWon',
  'DuelsWon',
  'Interceptions',
  'Blocks',
  'Saves',
  'YellowCards',
  'RedCards',
  'Corners',
  'Fouls',
  'Offsides',
  'xg',
  'xgot',
  'xga',
])

// Map fact kind → i18n key suffix (the part after "fact.").
// Keep in sync with `fact.*` keys in i18n/en.js and i18n/fa.js.
const FACT_KINDS = new Set([
  'venue',
  'referee',
  'attendance',
  'competition',
  'round',
  'kickoff',
  'weather',
  'temperature',
  'wind',
  'addedTime',
  'var',
  'lastEvent',
  'formation',
  'coach',
  'captain',
  'potm',
  'halfTime',
  'fullTime',
  'endExtraTime1st',
  'endExtraTime',
  'periodEnd',
  'period',
  'penaltyShootout',
  'possession',
  'xg',
  'shotsOnTarget',
  'shots',
  'corners',
  'fouls',
  'longBalls',
  'crosses',
  'clearances',
  'saves',
  'passAccuracy',
  'offsides',
  'substitution',
  'shootout',
  'penaltyMiss',
  'goal',
  'ownGoal',
  'penaltyGoal',
  'redCard',
  'yellowCard',
  'injury',
  'default',
])

// Map fact group name (English, as produced by matchDetailMapper) →
// i18n key suffix (the part after "match.").
const GROUP_NAMES = {
  'Match Information': 'matchInfo',
  Conditions: 'conditions',
  Statistics: 'statistics',
  'Team Information': 'teamInfo',
}

/**
 * Returns the translation key (`stat.{key}`) for a stat row, or `null` if the
 * stat key is not in the known set. The caller should fall back to the
 * original `stat.title` when this returns null.
 */
export function statTitleKey(stat) {
  const key = stat?.key
  if (!key || !STAT_KEYS.has(key)) return null
  return `stat.${key}`
}

/**
 * Returns the translation key (`fact.{kind}`) for a fact, or `null` if the
 * kind is not in the known set. The caller should fall back to the
 * original `fact.title` when this returns null.
 */
export function factTitleKey(fact) {
  const kind = fact?.kind
  if (!kind || !FACT_KINDS.has(kind)) return null
  return `fact.${kind}`
}

/**
 * Returns the translation key (`match.{groupKey}`) for a fact group name, or
 * `null` if the name is not a known group. The caller should fall back to
 * the original `group.name` when this returns null.
 */
export function groupNameKey(name) {
  if (!name) return null
  const suffix = GROUP_NAMES[name]
  return suffix ? `match.${suffix}` : null
}
