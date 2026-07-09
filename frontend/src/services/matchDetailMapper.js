// Maps the raw, deeply-nested /matches/:id backend payload (fotmob-style
// structure — see API_SETUP.md) into the flat shape src/data/mockData.js's
// `matchDetail` uses, so the existing match/* components keep working as-is.

function teamLogoUrl(teamId) {
  if (teamId == null) return null
  return `https://images.fotmob.com/image_resources/logo/teamlogo/${teamId}_small.png`
}

// Fotmob-style positionId ranges (see API_SETUP.md sample payload):
// GK < 20, DF 20-59, MF 60-89, FW >= 90. Used only as a fallback grouping
// when per-player pitch coordinates aren't available.
function positionBucket(positionId) {
  if (positionId == null) return 'MF'
  if (positionId < 20) return 'GK'
  if (positionId < 60) return 'DF'
  if (positionId < 90) return 'MF'
  return 'FW'
}

function mapStartXI(starters = []) {
  return (starters || []).map((p) => {
    // verticalLayout gives {x, y} already laid out for a top-down (vertical)
    // pitch: y runs from a team's own goal (~0) to the opposing goal (~1),
    // x is the lateral position (0 = left touchline, 1 = right touchline).
    // horizontalLayout is the same data for a left-to-right pitch, so its
    // axes are swapped relative to verticalLayout — fall back to that,
    // swapped, if verticalLayout is missing.
    const vLayout = p?.verticalLayout
    const hLayout = p?.horizontalLayout
    const x = vLayout?.x ?? hLayout?.y ?? null
    const y = vLayout?.y ?? hLayout?.x ?? null
    return {
      num: p?.shirtNumber,
      name: p?.name,
      pos: positionBucket(p?.positionId),
      x,
      y,
    }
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

function collectGoalEvents(goalsBlock, isHome) {
  const events = []
  ;(goalsBlock || []).forEach((byPlayer) => {
    Object.values(byPlayer || {}).forEach((arr) => {
      ;(arr || []).forEach((g) => {
        const parts = []
        if (g?.goalDescription) parts.push(g.goalDescription)
        if (g?.assistInput) parts.push(`assist by ${g.assistInput}`)
        events.push({
          sortMinute: (g?.time || 0) + (g?.overloadTime ? g.overloadTime / 100 : 0),
          minute: g?.overloadTimeStr ? `${g?.time ?? ''}${g.overloadTimeStr}` : g?.time,
          type: 'goal',
          team: isHome ? 'home' : 'away',
          player: g?.nameStr || g?.player?.name || null,
          text: parts.length ? `Goal — ${parts.join(', ')}` : 'Goal',
        })
      })
    })
  })
  return events
}

function flattenStats(statsRoot) {
  const groups = statsRoot?.Periods?.All?.stats || []
  const seen = new Set()
  const rows = []
  groups.forEach((group) => {
    ;(group?.stats || []).forEach((s) => {
      if (seen.has(s?.key) || !Array.isArray(s?.stats) || s.stats.length < 2) return
      seen.add(s.key)
      const [home, away] = s.stats
      let format
      if (s?.format === 'double') format = 'decimal'
      else if (/possession/i.test(s?.title || '')) format = 'percentage'
      rows.push({ title: s?.title, key: s?.key, home, away, format })
    })
  })
  return rows
}

export function mapMatchDetail(raw) {
  const d = raw?.MatchDetailData
  if (!d) return null

  const { content, general, header } = d
  const teams = Array.isArray(header?.teams) ? header.teams : []
  const [homeTeam, awayTeam] = teams
  const status = header?.status || {}
  const isLive = !!status.started && !status.finished

  const goalEvents = [
    ...collectGoalEvents(header?.events?.homeTeamGoals, true),
    ...collectGoalEvents(header?.events?.awayTeamGoals, false),
  ].sort((a, b) => (a.sortMinute ?? 0) - (b.sortMinute ?? 0))

  const lineupHome = content?.lineup?.homeTeam
  const lineupAway = content?.lineup?.awayTeam
  const hasLineups = !!(lineupHome?.starters?.length && lineupAway?.starters?.length)

  return {
    general: {
      matchId: general?.matchId,
      round: general?.leagueRoundName ?? general?.matchRound ?? null,
      leagueName: general?.leagueName ?? null,
      venue: null,
      referee: null,
      attendance: null,
      kickoff: general?.matchTimeUTCDate ?? null,
    },
    header: {
      status: {
        short: status?.reason?.short || (isLive ? 'LIVE' : ''),
        long: status?.reason?.long || null,
        finished: !!status?.finished,
        started: !!status?.started,
      },
      home: {
        id: homeTeam?.id ?? general?.homeTeam?.id,
        name: homeTeam?.name ?? general?.homeTeam?.name ?? 'Home',
        short: homeTeam?.name ?? general?.homeTeam?.name ?? 'Home',
        score: homeTeam?.score ?? null,
        fifaRank: homeTeam?.fifaRank ?? null,
        logo: homeTeam?.imageUrl || teamLogoUrl(homeTeam?.id ?? general?.homeTeam?.id),
      },
      away: {
        id: awayTeam?.id ?? general?.awayTeam?.id,
        name: awayTeam?.name ?? general?.awayTeam?.name ?? 'Away',
        short: awayTeam?.name ?? general?.awayTeam?.name ?? 'Away',
        score: awayTeam?.score ?? null,
        fifaRank: awayTeam?.fifaRank ?? null,
        logo: awayTeam?.imageUrl || teamLogoUrl(awayTeam?.id ?? general?.awayTeam?.id),
      },
    },
    events: goalEvents.map(({ sortMinute, ...e }) => e),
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
    // Not present in the backend payload — components using these are hidden
    // when null rather than showing fabricated numbers.
    momentum: null,
    prediction: null,
  }
}

export default mapMatchDetail
