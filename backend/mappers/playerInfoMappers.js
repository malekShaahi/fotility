export const playerInfoMapper = (player) => {
  const age = player.playerInformation.find(
    (item) => item.translationKey === "age_sentencecase",
  )?.value.numberValue;

  const country = player.playerInformation.find(
    (item) => item.translationKey === "country_sentencecase",
  )?.value.fallback;

  return {
    id: player.id,
    playerIcon: `https://images.fotmob.com/image_resources/playerimages/${player.id}.png`,
    gender: player.gender,
    isCaptain: player.isCaptain,
    isCoach: player.isCoach,
    name: player.name,
    status: player.status,
    team: player.primaryTeam?.teamName ?? null,
    teamId: player.primaryTeam?.teamId ?? null,
    position: player.positionDescription?.primaryPosition ?? null,
    age,
    country,
  };
};
