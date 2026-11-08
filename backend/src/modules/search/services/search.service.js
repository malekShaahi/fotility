import PlayerInfo from "../../players/models/PlayerInfo.js";
import TeamInfo from "../../teams/models/TeamInfo.js";
import seatchAll from "../../../integrations/fotmob/services/search.service.js";
import { redisClient } from "../../../redis/cleint.js";

const SEARCH_CACHE_TTL_SECONDS = 30 * 60;

const fotmobData = async (name) => {
  const fetchFotmob = await seatchAll(name);

  return Array.isArray(fetchFotmob) && fetchFotmob[0]?.suggestions
    ? fetchFotmob[0].suggestions
    : [];
};

export const findPlayerByName = async (name) => {
  const redisSearchPlayerKey = `redis:search:player:${name}`;

  const cachedPlayer = await redisClient.get(redisSearchPlayerKey);

  if (cachedPlayer) return JSON.parse(cachedPlayer);

  const player = await PlayerInfo.find({
    $or: [
      { name: { $regex: name, $options: "i" } },
      { nameFa: { $regex: name, $options: "i" } },
    ],
  })
    .limit(10)
    .select("name id playerIcon country nameFa -_id team");

  await redisClient.setEx(
    redisSearchPlayerKey,
    SEARCH_CACHE_TTL_SECONDS,
    JSON.stringify(player),
  );

  if (player.length) return player;

  const data = await fotmobData(name);

  const formatedData = data
    .filter((item) => item?.type === "player")
    .slice(0, 10)
    .map((item) => ({
      team: item.teamName,
      id: Number(item.id),
      name: item.name,
      playerIcon: `https://images.fotmob.com/image_resources/playerimages/${item.id}.png`,
    }));

  await redisClient.setEx(
    redisSearchPlayerKey,
    SEARCH_CACHE_TTL_SECONDS,
    JSON.stringify(formatedData),
  );

  return formatedData;
};

export const findTeamByName = async (name) => {
  const redisSearchPlayerKey = `redis:search:team:${name}`;

  const cachedTeam = await redisClient.get(redisSearchPlayerKey);

  if (cachedTeam) return JSON.parse(cachedTeam);

  const team = await TeamInfo.find({
    $or: [
      { name: { $regex: name, $options: "i" } },
      { nameFa: { $regex: name, $options: "i" } },
    ],
  })
    .limit(10)
    .select("name id primaryLeagueId primaryLeagueName teamLogo -_id");

  await redisClient.setEx(
    redisSearchPlayerKey,
    SEARCH_CACHE_TTL_SECONDS,
    JSON.stringify(team),
  );

  if (team.length) return team;

  const data = await fotmobData(name);

  const formatedData = data
    .filter((item) => item?.type === "team")
    .slice(0, 10)
    .map((item) => ({
      id: item.id,
      name: item.name,
      teamLogo: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.id}.png`,
      primaryLeagueName: item.leagueName,
      primaryLeagueId: item.leagueId,
    }));

  await redisClient.setEx(
    redisSearchPlayerKey,
    SEARCH_CACHE_TTL_SECONDS,
    JSON.stringify(formatedData),
  );

  return formatedData;
};

export const findMatchByName = async (name) => {
  const redisSearchPlayerKey = `redis:search:match:${name}`;

  const cachedMatch = await redisClient.get(redisSearchPlayerKey);

  if (cachedMatch) return JSON.parse(cachedMatch);

  const data = await fotmobData(name);

  const formatedData = data
    .filter((item) => item?.type === "match")
    .slice(0, 10)
    .map((item) => ({
      matchId: item.id,
      awayTeam: {
        id: item.awayTeamId,
        name: item.awayTeamName,
      },
      homeTeam: {
        id: item.homeTeamId,
        name: item.homeTeamName,
      },
      cancelled: item.status?.cancelled ?? false,
      finished: item.status?.finished ?? false,
      started: item.status?.started ?? false,
      utcTime: item.status?.utcTime ?? null,
      teams: [
        {
          imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.awayTeamId}_small.png`,
        },
        {
          imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.homeTeamId}_small.png`,
        },
      ],
    }));

  await redisClient.setEx(
    redisSearchPlayerKey,
    SEARCH_CACHE_TTL_SECONDS,
    JSON.stringify(formatedData),
  );

  return formatedData;
};
