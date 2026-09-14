export const playerInfoMapper = (player) => {
  const age = player.playerInformation.find(
    (item) => item.translationKey === "age_sentencecase",
  )?.value.numberValue;

  const country = player.playerInformation.find(
    (item) => item.translationKey === "country_sentencecase",
  )?.value.fallback;

  const shirtNumber = player.playerInformation.find(
    (item) => item.translationKey === "shirt",
  )?.value.numberValue;

  const mainPosition = player.positionDescription?.positions?.find(
    (position) => position.isMainPosition,
  );

  return {
    id: player.id,
    playerIcon: `https://images.fotmob.com/image_resources/playerimages/${player.id}.png`,
    gender: player.gender,
    isCaptain: player.isCaptain,
    isCoach: player.isCoach,
    name: player.name,
    lastName: "",
    status: player.status,

    team: player.primaryTeam?.teamName ?? null,
    teamId: player.primaryTeam?.teamId ?? null,

    country,
    age,

    ShirtNumbet: shirtNumber ?? null,

    position: player.positionDescription?.primaryPosition ?? null,

    positionId: mainPosition?.position ?? null,

    pitchPositionData: mainPosition?.pitchPositionData ?? null,
  };
};
