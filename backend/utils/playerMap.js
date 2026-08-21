import PlayerInfo from "../models/PlayerInfo.js";

const attachPlayers = (players, playerMap) => {
  return (players ?? []).map((player) => ({
    ...player,
    playerInfo: playerMap.get(player.id),
  }));
};

const attachPlayersToLineup = (team, playerMap) => {
  if (!team) return;

  return {
    ...team,

    starters: attachPlayers(team.starters, playerMap),
    subs: attachPlayers(team.subs, playerMap),
  };
};

export const getPlayers = async (matche) => {
  const lineup = matche.content?.lineup;

  if (!lineup) return matche;

  // get all plyerIds

  const playerIds = [
    ...(lineup.homeTeam?.starters ?? []),
    ...(lineup.awayTeam?.starters ?? []),
    ...(lineup.homeTeam?.subs ?? []),
    ...(lineup.awayTeam?.subs ?? []),
  ].map((player) => player.id);

  // deleted repated ids

  const uniqueIds = [...new Set(playerIds)];

  if (!uniqueIds.length) return matche;

  // get players

  const players = await PlayerInfo.find({ id: { $in: uniqueIds } })
    .select(
      "id age country gender isCaptain isCoach name playerIcon status team teamId positionId -_id",
    )
    .lean();

  const playerMap = new Map(players.map((player) => [player.id, player]));

  // concat data to lineup

  return {
    ...matche,

    content: {
      ...matche.content,
      lineup: {
        ...lineup,
        homeTeam: attachPlayersToLineup(lineup.homeTeam, playerMap),
        awayTeam: attachPlayersToLineup(lineup.awayTeam, playerMap),
      },
    },
  };
};
