import TeamInfo from "../../modules/teams/models/TeamInfo.js";
import PlayerInfo from "../../modules/players/models/PlayerInfo.js";

class MatchDataEnricher {
  async getTeams(teamId) {
    const teamInfo = await TeamInfo.find({ id: { $in: teamId } })
      .select("id country name primaryLeagueName teamLogo -_id nameFa")
      .lean();

    return new Map(teamInfo.map((team) => [team.id, team]));
  }
  async attachTeams(matches) {
    const teamIds = [
      ...new Set(
        matches.flatMap((match) => [match.awayTeam.id, match.homeTeam.id]),
      ),
    ];

    const teamMap = await this.getTeams(teamIds);

    return matches.map((match) => ({
      ...match,
      homeTeam: teamMap.get(match.homeTeam.id),
      awayTeam: teamMap.get(match.awayTeam.id),
    }));
  }
  async attachTeamsToMatch(match) {
    const teamIds = [match.general.homeTeam.id, match.general.awayTeam.id];

    const teamMap = await this.getTeams(teamIds);

    return {
      ...match,
      general: {
        ...match.general,
        homeTeam: teamMap.get(match.general.homeTeam.id),
        awayTeam: teamMap.get(match.general.awayTeam.id),
      },
    };
  }

  async getPlayer(playerId) {
    const players = await PlayerInfo.find({ id: { $in: playerId } })
      .select(
        "id age country gender isCaptain isCoach name playerIcon status team teamId positionId -_id nameFa",
      )
      .lean();

    return new Map(players.map((player) => [player.id, player]));
  }

  attachPlayers(players, playerMap) {
    return (players ?? []).map((player) => ({
      ...player,
      playerInfo: playerMap.get(player.id),
    }));
  }

  attachPlayersToLineup(team, playerMap) {
    if (!team) return;

    return {
      ...team,
      starters: this.attachPlayers(team.starters, playerMap),
      subs: this.attachPlayers(team.subs, playerMap),
    };
  }

  async attachPlayersToTeam(match) {
    const lineup = match?.content?.lineup;
    if (!lineup) return match;

    const playerIds = [
      ...(lineup.homeTeam?.starters ?? []),
      ...(lineup.awayTeam?.starters ?? []),
      ...(lineup.homeTeam?.subs ?? []),
      ...(lineup.awayTeam?.subs ?? []),
    ].map((player) => player.id);

    const uniqueIds = [...new Set(playerIds)];
    const playerMap = await this.getPlayer(uniqueIds);

    return {
      ...match,
      content: {
        ...match.content,
        lineup: {
          ...lineup,
          homeTeam: this.attachPlayersToLineup(lineup.homeTeam, playerMap),
          awayTeam: this.attachPlayersToLineup(lineup.awayTeam, playerMap),
        },
      },
    };
  }
}

export default MatchDataEnricher;
