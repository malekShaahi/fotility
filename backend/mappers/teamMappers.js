export const teamInfoMapper = (teamData) => {
  return {
    country: teamData.details.country,
    gender: teamData.details.gender,
    id: teamData.details.id,
    name: teamData.details.name,
    primaryLeagueId: teamData.details.primaryLeagueId,
    primaryLeagueName: teamData.details.primaryLeagueName,
  };
};
