export const teamInfoMapper = (teamData) => {
  return {
    country: teamData.details.country,
    gender: teamData.details.gender,
    id: teamData.details.id,
    name: teamData.details.name,
    primaryLeagueId: teamData.details.primaryLeagueId,
    primaryLeagueName: teamData.details.primaryLeagueName,
    teamLogo: `https://images.fotmob.com/image_resources/logo/teamlogo/${teamData.details.id}.png`,
  };
};
