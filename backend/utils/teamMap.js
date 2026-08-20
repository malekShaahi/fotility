import TeamInfo from "../models/TeamInfo.js";

export const getTeamData = async (matches) => {
  const teamIds = [
    ...new Set(
      matches.flatMap((match) => [match.awayTeam.id, match.homeTeam.id]),
    ),
  ];

  const teams = await TeamInfo.find({ id: { $in: teamIds } })
    .select("id country name primaryLeagueName teamLogo -_id")
    .lean();

  const teamMap = new Map(teams.map((team) => [team.id, team]));

  return matches.map((match) => ({
    ...match,
    homeTeam: teamMap.get(match.homeTeam.id),
    awayTeam: teamMap.get(match.awayTeam.id),
  }));
};

export const getTeamDataObject = async (matches) => {
  const teamIds = [matches.general.homeTeam.id, matches.general.awayTeam.id];

  const teams = await TeamInfo.find({ id: { $in: teamIds } })
    .select("id country name teamLogo -_id")
    .lean();

  const teamMap = new Map(teams.map((team) => [team.id, team]));

  matches.general.homeTeam = teamMap.get(matches.general.homeTeam.id);
  matches.general.awayTeam = teamMap.get(matches.general.awayTeam.id);

  return matches;
};
