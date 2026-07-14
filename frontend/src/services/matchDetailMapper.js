// Maps the raw, deeply-nested /matches/:id backend payload into the
// flat shape the match/* components consume.
//
// Backend structure (from prompt.txt):
//   raw.MatchDetailData.header.events
//     .homeTeamGoals  — array of { lastName: [goalObj, ...], ... }
//     .awayTeamGoals  — same
//     .homeTeamRedCards — array of red-card objects (or [{}] if none)
//     .awayTeamRedCards — same
//   raw.MatchDetailData.content.h2h.matches — previous meetings
//   raw.MatchDetailData.content.lineup.{homeTeam,awayTeam}
//   raw.MatchDetailData.content.stats.Periods.All.stats[]
//   raw.MatchDetailData.general — matchId, leagueName, etc.
//   raw.MatchDetailData.header.status — started, finished, reason, liveTime
//   raw.MatchDetailData.header.teams[0,1] — name, score, id, imageUrl, fifaRank

function teamLogoUrl(teamId) {
  if (teamId == null) return null
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}_small.png`
}

/**
 * Extract the surname (last word) from a full name.
 * Used only for scorer display in the Match Details header.
 * "Lamine Yamal" → "Yamal", "Virgil van Dijk" → "Dijk"
 * Falls back to the full name if it's a single word.
 */
function toSurname(name) {
  if (!name) return null
  const trimmed = name.trim()
  const parts = trimmed.split(/\s+/)
  return parts.length > 1 ? parts[parts.length - 1] : trimmed
}

function positionBucket(positionId) {
  if (positionId == null) return 'MF'
  if (positionId < 20) return 'GK'
  if (positionId < 60) return 'DF'
  if (positionId < 90) return 'MF'
  return 'FW'
}

function mapStartXI(starters = []) {
  return (starters || []).map((p) => {
    const vLayout = p?.verticalLayout
    const hLayout = p?.horizontalLayout
    const x = vLayout?.x ?? hLayout?.y ?? null
    const y = vLayout?.y ?? hLayout?.x ?? null
    return { num: p?.shirtNumber, name: p?.name, pos: positionBucket(p?.positionId), x, y }
  })
}

function mapPlayerRatings(team) {
  const pool = [...(team?.starters || []), ...(team?.subs || [])]
  const rated = pool
    .filter((p) => p?.performance?.seasonRating != null)
    .sort((a, b) => (b?.performance?.seasonRating ?? 0) - (a?.performance?.seasonRating ?? 0))
    .slice(0, 5)
  return rated.map((p) => ({ name: p?.name, rating: p?.performance?.seasonRating }))
}

// ─── Minute formatting ────────────────────────────────────────────
// Backend goal fields:
//   time             — number, e.g. 15, 90
//   overloadTime     — number | null, e.g. 2, null
//   overloadTimeStr  — string | false, e.g. "+2", false
//
// When overloadTimeStr is truthy (not false, not null, not ""):
//   e.g. time=90, overloadTimeStr="+2"  →  "90+2'"
// When overloadTime is a positive number but no string:
//   e.g. time=90, overloadTime=2        →  "90+2'"
// Otherwise:
//   e.g. time=15                         →  "15'"

function buildMinute(g) {
  const base = g?.time
  if (base == null) return ''
  const str = g?.overloadTimeStr
  if (str && str !== false) return `${base}${str}'`
  const ot = g?.overloadTime
  if (ot != null && ot > 0) return `${base}+${ot}'`
  return `${base}'`
}

// ─── Goal events ──────────────────────────────────────────────────
// header.events.homeTeamGoals / awayTeamGoals is an array of objects
// keyed by player lastName, each containing an array of goal objects.

function collectGoalEvents(goalsBlock, isHome) {
  const events = []
  ;(goalsBlock || []).forEach((byPlayer) => {
    if (!byPlayer || typeof byPlayer !== 'object') return
    Object.values(byPlayer).forEach((arr) => {
      ;(arr || []).forEach((g) => {
        if (!g || typeof g !== 'object' || !g.time) return // skip empty {}

        const parts = []
        if (g.goalDescription) parts.push(g.goalDescription)
        if (g.assistInput) parts.push(`assist by ${g.assistInput}`)

        // Determine goal sub-type from backend fields
        let type = 'goal'
        if (g.ownGoal === true) {
          type = 'own-goal'
        } else if (g.isPenaltyShootoutEvent) {
          type = 'penalty-goal'
        } else if ((g.goalDescriptionKey || '').includes('penalty')) {
          type = 'penalty-goal'
        }

        events.push({
          sortMinute: g.time + (g.overloadTime ? g.overloadTime / 100 : 0),
          minute: buildMinute(g),
          type,
          team: isHome ? 'home' : 'away',
          player: g.nameStr || g.player?.name || null,
          assist: g.assistInput || null,
          text: parts.length ? `Goal — ${parts.join(', ')}` : 'Goal',
        })
      })
    })
  })
  return events
}

// ─── Red card events ──────────────────────────────────────────────
// header.events.homeTeamRedCards / awayTeamRedCards is an array.
// May contain empty objects {} when no red cards occurred.

function collectRedCardEvents(cardsBlock, isHome) {
  const events = []
  ;(cardsBlock || []).forEach((card) => {
    if (!card || typeof card !== 'object' || !card.time) return // skip empty {}
    const minute = buildMinute(card)
    events.push({
      sortMinute: card.time + (card.overloadTime ? card.overloadTime / 100 : 0),
      minute,
      type: 'red',
      team: isHome ? 'home' : 'away',
      player: card.nameStr || card.player?.name || null,
      text: 'Red Card',
    })
  })
  return events
}

// ─── Coach yellow/red cards ────────────────────────────────────────
// Found in content.lineup.{team}.coach.performance.events[]

function collectCoachEvents(lineupTeam, isHome) {
  const events = []
  const coachEvents = lineupTeam?.coach?.performance?.events || []
  coachEvents.forEach((ev) => {
    if (!ev || !ev.time) return
    const t = ev.type
    let type = 'other'
    let text = ev.text || 'Event'
    if (t === 'yellowCard') { type = 'yellow'; text = 'Yellow Card (Coach)' }
    else if (t === 'redCard') { type = 'red'; text = 'Red Card (Coach)' }
    events.push({
      sortMinute: ev.time,
      minute: `${ev.time}'`,
      type,
      team: isHome ? 'home' : 'away',
      player: lineupTeam?.coach?.name || 'Coach',
      text,
    })
  })
  return events
}

// ─── Incidents (future-proof: yellow cards, substitutions, etc.) ────
// If the backend adds content.incidents.incidents[] in the future,
// this function will extract yellow cards, second yellows, substitutions,
// VAR reviews, injuries, period markers, penalty misses, etc.
//
// Expected incident shape:
//   { type: 'yellowCard'|'redCard'|'substitution'|'varReview'|...,
//     time: number, overloadTime: number|null, isHome: boolean,
//     player: { name, id },
//     assistPlayer: { name, id },   // for substitutions: playerOut
//     reason: string, text: string }

function collectIncidentsEvents(incidentsRoot) {
  const incidents = incidentsRoot?.incidents
  if (!Array.isArray(incidents)) return []

  return incidents.map((inc) => {
    if (!inc || !inc.time) return null

    const t = inc.type || inc.incidentType || ''
    let type = 'other'
    let text = inc.text || inc.reason || ''
    let playerIn = null
    let playerOut = null

    if (t === 'goal' || t === 'Goal') {
      type = inc.ownGoal ? 'own-goal' : 'goal'
      text = 'Goal'
    } else if (t === 'yellowCard') {
      type = 'yellow'
      text = 'Yellow Card'
    } else if (t === 'redCard') {
      type = 'red'
      text = 'Red Card'
    } else if (t === 'substitution' || t === 'Substitution') {
      type = 'sub'
      playerOut = inc.player?.name || inc.playerOut?.name || null
      playerIn = inc.assistPlayer?.name || inc.playerIn?.name || null
      text = playerIn ? `In: ${playerIn}` : 'Substitution'
    } else if (t === 'varReview' || t === 'VAR') {
      type = 'var'
      text = inc.reason || 'VAR Review'
    } else if (t === 'injury' || t === 'Injury') {
      type = 'injury'
      text = inc.reason || 'Injury'
    } else if (t === 'period' || t === 'Period') {
      type = 'period'
      text = inc.text || inc.reason || ''
    } else if (t === 'penaltyMiss' || t === 'MissedPenalty') {
      type = 'penalty-miss'
      text = 'Penalty Missed'
    } else if (t === 'penaltyGoal' || t === 'PenaltyGoal') {
      type = 'penalty-goal'
      text = 'Penalty Goal'
    }

    const base = inc.time
    const str = inc.overloadTimeStr
    let minute = `${base}'`
    if (str && str !== false) minute = `${base}${str}'`
    else if (inc.overloadTime != null && inc.overloadTime > 0) minute = `${base}+${inc.overloadTime}'`

    return {
      sortMinute: base + (inc.overloadTime ? inc.overloadTime / 100 : 0),
      minute,
      type,
      team: inc.isHome ? 'home' : 'away',
      player: inc.player?.name || null,
      playerIn,
      playerOut,
      text,
    }
  }).filter(Boolean)
}

// ─── H2H mapping ──────────────────────────────────────────────────
// content.h2h.matches[] — each: { home, away, league, time, status }
//   status.scoreStr — e.g. "2 - 1", "0 - 0"
//   status.finished  — boolean
// content.h2h.summary — [homeTeamWins, draws, awayTeamWins]

function parseScoreStr(scoreStr) {
  if (!scoreStr || typeof scoreStr !== 'string') return [null, null]
  const parts = scoreStr.split(/\s*[-–]\s*/)
  if (parts.length !== 2) return [null, null]
  const h = parseInt(parts[0], 10)
  const a = parseInt(parts[1], 10)
  return [Number.isNaN(h) ? null : h, Number.isNaN(a) ? null : a]
}

function mapH2H(h2hRoot, currentHomeId, currentAwayId) {
  const matches = h2hRoot?.matches
  if (!Array.isArray(matches) || !matches.length) return null

  const summaryArr = Array.isArray(h2hRoot?.summary) ? h2hRoot.summary : []
  // summary is [homeTeamWins, draws, awayTeamWins] from backend perspective
  const backendHomeWins = summaryArr[0] ?? 0
  const backendDraws = summaryArr[1] ?? 0
  const backendAwayWins = summaryArr[2] ?? 0

  // Sort matches by date descending (most recent first)
  const sorted = [...matches].sort((a, b) => {
    const da = a?.time?.utcTime?.$date || a?.time?.utcTime || 0
    const db = b?.time?.utcTime?.$date || b?.time?.utcTime || 0
    return (typeof db === 'string' ? new Date(db).getTime() : db)
         - (typeof da === 'string' ? new Date(da).getTime() : da)
  })

  const mapped = sorted.map((m) => {
    const isFinished = m?.status?.finished === true
    const scoreStr = m?.status?.scoreStr || null
    const [homeScore, awayScore] = parseScoreStr(scoreStr)

    // Determine winner relative to the CURRENT match's home team
    // An H2H match might have either team as home/away
    let result = null // 'home' | 'away' | 'draw'
    if (isFinished && homeScore != null && awayScore != null) {
      if (homeScore > awayScore) {
        // The home team in THIS H2H match won.
        // Is that the current match's home team?
        result = m?.home?.id === currentHomeId ? 'home' : 'away'
      } else if (homeScore < awayScore) {
        result = m?.away?.id === currentHomeId ? 'home' : 'away'
      } else {
        result = 'draw'
      }
    }

    return {
      home: { id: m?.home?.id, name: m?.home?.name || '' },
      away: { id: m?.away?.id, name: m?.away?.name || '' },
      league: m?.league?.name || null,
      leagueId: m?.league?.id || null,
      date: m?.time?.utcTime?.$date || m?.time?.utcTime || null,
      finished: isFinished,
      scoreStr,
      homeScore,
      awayScore,
      result, // from current-match perspective: 'home' | 'away' | 'draw'
    }
  })

  // ── Compute stats from finished matches with scores ──
  const finished = mapped.filter(m => m.finished && m.homeScore != null)
  let homeWins = 0, awayWins = 0, draws = 0
  let homeGoals = 0, awayGoals = 0
  let biggestHomeWin = null // { margin, scoreStr, date }
  let biggestAwayWin = null
  let biggestDraw = null

  finished.forEach(m => {
    const hs = m.homeScore
    const as = m.awayScore

    if (m.result === 'home') homeWins++
    else if (m.result === 'away') awayWins++
    else draws++

    // Goals scored by each team from current-match perspective
    // If current home is the H2H home: homeGoals += hs, awayGoals += as
    if (m.home.id === currentHomeId) {
      homeGoals += hs
      awayGoals += as
    } else {
      homeGoals += as
      awayGoals += hs
    }

    const margin = Math.abs(hs - as)
    if (m.result === 'home') {
      if (!biggestHomeWin || margin > biggestHomeWin.margin) {
        biggestHomeWin = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name }
      }
    } else if (m.result === 'away') {
      if (!biggestAwayWin || margin > biggestAwayWin.margin) {
        biggestAwayWin = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name }
      }
    } else {
      if (!biggestDraw || margin > biggestDraw.margin || (margin === 0 && hs > (biggestDraw?.homeScore ?? 0))) {
        biggestDraw = { margin, homeScore: hs, awayScore: as, scoreStr: m.scoreStr, date: m.date, homeName: m.home.name, awayName: m.away.name }
      }
    }
  })

  // Prefer backend summary counts over computed ones
  const useBackendSummary = summaryArr.length === 3
  const totalMatches = mapped.length
  const totalFinished = finished.length
  const avgGoals = totalFinished > 0 ? ((homeGoals + awayGoals) / totalFinished).toFixed(1) : '0.0'
  const lastMeeting = sorted[0] ? (sorted[0].time?.utcTime?.$date || sorted[0].time?.utcTime || null) : null

  // ── Longest winning streak ──
  // Form from most recent to oldest
  const formStrip = mapped
    .filter(m => m.finished && m.result)
    .map(m => m.result) // 'home' | 'away' | 'draw'
  // home win = W, away win = L, draw = D

  let longestHomeStreak = 0, longestAwayStreak = 0
  let currentStreak = 0, streakTeam = null
  formStrip.forEach(r => {
    if (r === streakTeam && r !== 'draw') {
      currentStreak++
    } else {
      currentStreak = 1
      streakTeam = r
    }
    if (r === 'home') longestHomeStreak = Math.max(longestHomeStreak, currentStreak)
    else if (r === 'away') longestAwayStreak = Math.max(longestAwayStreak, currentStreak)
  })

  // Biggest victory overall
  const biggestVictory = [biggestHomeWin, biggestAwayWin]
    .filter(Boolean)
    .sort((a, b) => b.margin - a.margin)[0] || null

  return {
    matches: mapped,
    stats: {
      totalMatches,
      homeWins: useBackendSummary ? backendHomeWins : homeWins,
      awayWins: useBackendSummary ? backendAwayWins : awayWins,
      draws: useBackendSummary ? backendDraws : draws,
      homeGoals,
      awayGoals,
      avgGoals,
      biggestVictory,
      longestHomeWinStreak: longestHomeStreak,
      longestAwayWinStreak: longestAwayStreak,
      lastMeetingDate: lastMeeting,
    },
    formStrip,
    hasScores: finished.length > 0,
    lastMatch: mapped[0] || null,
  }
}

// ─── Stats ────────────────────────────────────────────────────────

function extractStatValue(v) {
  if (v === null || v === undefined) return 0
  if (typeof v === 'object' && !Array.isArray(v)) {
    const n = Number(v?.value ?? 0)
    return Number.isNaN(n) ? 0 : n
  }
  const n = Number(v)
  return Number.isNaN(n) ? 0 : n
}

function flattenStats(statsRoot) {
  const groups = statsRoot?.Periods?.All?.stats || []
  const seen = new Set()
  const rows = []
  groups.forEach((group) => {
    ;(group?.stats || []).forEach((s) => {
      if (seen.has(s?.key) || !Array.isArray(s?.stats) || s.stats.length < 2) return
      seen.add(s.key)
      const home = extractStatValue(s.stats[0])
      const away = extractStatValue(s.stats[1])
      let format
      if (s?.format === 'double') format = 'decimal'
      else if (/possession/i.test(s?.title || '')) format = 'percentage'
      rows.push({ title: s?.title, key: s?.key, home, away, format })
    })
  })
  return rows
}

// ─── Main mapper ──────────────────────────────────────────────────

export function mapMatchDetail(raw) {
  const d = raw?.MatchDetailData
  if (!d) return null

  const { content, general, header } = d
  const teams = Array.isArray(header?.teams) ? header.teams : []
  const [homeTeam, awayTeam] = teams
  const status = header?.status || {}
  const isLive = !!status.started && !status.finished

  // ── Events ──
  const goalEvents = [
    ...collectGoalEvents(header?.events?.homeTeamGoals, true),
    ...collectGoalEvents(header?.events?.awayTeamGoals, false),
  ]
  const redCardEvents = [
    ...collectRedCardEvents(header?.events?.homeTeamRedCards, true),
    ...collectRedCardEvents(header?.events?.awayTeamRedCards, false),
  ]

  // Coach cards (e.g. yellowCard on coach)
  const lineupHome = content?.lineup?.homeTeam
  const lineupAway = content?.lineup?.awayTeam
  const coachEvents = [
    ...collectCoachEvents(lineupHome, true),
    ...collectCoachEvents(lineupAway, false),
  ]

  // ── Incidents (yellow cards, subs, VAR, etc.) ──
  const incidentEvents = collectIncidentsEvents(content?.incidents)

  // Deduplicate: if incidents already produced goal/red events that overlap
  // with header.events, keep the header version (more detailed)
  const incidentKeys = new Set(incidentEvents.map(e => `${e.type}-${e.sortMinute}-${e.player}`))
  const filteredIncidents = incidentEvents.filter(e => {
    // Skip goal/red events already covered by header.events
    if ((e.type === 'goal' || e.type === 'own-goal' || e.type === 'penalty-goal' || e.type === 'red')
        && goalEvents.concat(redCardEvents).some(h =>
          h.type === e.type && h.sortMinute === e.sortMinute && h.player === e.player)) {
      return false
    }
    return true
  })

  const allEvents = [...goalEvents, ...redCardEvents, ...coachEvents, ...filteredIncidents]
    .sort((a, b) => (a.sortMinute ?? 0) - (b.sortMinute ?? 0))

  // ── Goal scorers for scoreboard header (surname only) ──
  const homeGoalScorers = goalEvents
    .filter((e) => e.team === 'home')
    .map((e) => ({ player: toSurname(e.player), minute: e.minute, type: e.type }))

  const awayGoalScorers = goalEvents
    .filter((e) => e.team === 'away')
    .map((e) => ({ player: toSurname(e.player), minute: e.minute, type: e.type }))

  // ── Red card counts per team ──
  const homeRedCards = redCardEvents.filter((e) => e.team === 'home').length
  const awayRedCards = redCardEvents.filter((e) => e.team === 'away').length

  // ── Lineups ──
  const hasLineups = !!(lineupHome?.starters?.length && lineupAway?.starters?.length)

  // ── Status string ──
  // Same priority as the list mapper:
  //   cancelled → "Cancelled"
  //   finished  → backend reason.short, fallback "FT"
  //   Non-minute reason.short (HT, ET, Break, Pen, Susp., Postp., AET …) → verbatim
  //   Running minute (liveTime.short with digits, or matchTime number) → build
  //   Fallback → "LIVE"
  let statusShort = ''
  const isCancelled = !!status?.cancelled
  if (isCancelled) {
    statusShort = 'Cancelled'
  } else if (status?.finished) {
    statusShort = status?.reason?.short || 'FT'
  } else if (isLive) {
    const reasonShort = status?.reason?.short ?? ''
    const liveTimeShort = status?.liveTime?.short ?? ''
    const matchTime = status?.matchTime ?? ''
    if (reasonShort && !/\d/.test(reasonShort)) {
      statusShort = reasonShort
    } else if (/\d/.test(liveTimeShort)) {
      statusShort = liveTimeShort
    } else if (matchTime != null && matchTime !== '') {
      statusShort = `${matchTime}'`
    } else if (reasonShort) {
      statusShort = reasonShort
    } else {
      statusShort = 'LIVE'
    }
  } else {
    statusShort = status?.reason?.short || ''
  }

  // ── H2H ──
  const homeName = homeTeam?.name ?? general?.homeTeam?.name ?? 'Home'
  const awayName = awayTeam?.name ?? general?.awayTeam?.name ?? 'Away'
  const homeId = homeTeam?.id ?? general?.homeTeam?.id
  const awayId = awayTeam?.id ?? general?.awayTeam?.id
  const h2h = mapH2H(content?.h2h, homeId, awayId)

  return {
    general: {
      matchId: general?.matchId,
      round: general?.leagueRoundName ?? general?.matchRound ?? null,
      leagueName: general?.leagueName ?? null,
      venue: general?.venue ?? null,
      referee: general?.referee ?? null,
      attendance: general?.attendance ?? null,
      kickoff: general?.matchTimeUTCDate ?? null,
    },
    header: {
      status: {
        short: statusShort,
        long: status?.reason?.long || null,
        finished: !!status?.finished,
        started: !!status?.started,
        cancelled: isCancelled,
      },
      home: {
        id: homeTeam?.id ?? general?.homeTeam?.id,
        name: homeName,
        short: homeName,
        score: homeTeam?.score ?? null,
        fifaRank: homeTeam?.fifaRank ?? null,
        logo: homeTeam?.imageUrl || teamLogoUrl(homeTeam?.id ?? general?.homeTeam?.id),
        goalScorers: homeGoalScorers,
        redCards: homeRedCards,
      },
      away: {
        id: awayTeam?.id ?? general?.awayTeam?.id,
        name: awayName,
        short: awayName,
        score: awayTeam?.score ?? null,
        fifaRank: awayTeam?.fifaRank ?? null,
        logo: awayTeam?.imageUrl || teamLogoUrl(awayTeam?.id ?? general?.awayTeam?.id),
        goalScorers: awayGoalScorers,
        redCards: awayRedCards,
      },
    },
    events: allEvents,
    h2h,
    stats: flattenStats(content?.stats),
    lineups: hasLineups
      ? {
          home: { formation: lineupHome?.formation, startXI: mapStartXI(lineupHome?.starters) },
          away: { formation: lineupAway?.formation, startXI: mapStartXI(lineupAway?.starters) },
        }
      : null,
    playerRatings: hasLineups
      ? { home: mapPlayerRatings(lineupHome), away: mapPlayerRatings(lineupAway) }
      : null,
    momentum: null,
    prediction: null,
  }
}

export default mapMatchDetail