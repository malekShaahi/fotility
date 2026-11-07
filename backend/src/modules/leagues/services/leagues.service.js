import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Match from "../../matches/models/Match.js";
import Playoff from "../../matches/models/Playoff.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import { redisClient } from "../../../redis/cleint.js";

const LEAGUE_CACHE_TTL_SECONDS = 6 * 60 * 60;

export const getAllLeague = async () => {
  const redisLeagueKey = "redis:league:all";
  const cachedLeagues = await redisClient.get(redisLeagueKey);

  if (cachedLeagues) return JSON.parse(cachedLeagues);

  const leagueData = await LeagueDetail.find()
    .select("-_id -__v -allAvailableSeasons")
    .lean();

  const uniqueLeagues = [
    ...new Map(leagueData.map((league) => [league.name, league])).values(),
  ];

  await redisClient.setEx(
    redisLeagueKey,
    LEAGUE_CACHE_TTL_SECONDS,
    JSON.stringify(uniqueLeagues),
  );

  return uniqueLeagues;
};

export const getTableWithLeagueId = async (leagueId, season) => {
  return Table.findOne({
    leagueId: Number(leagueId),
    $or: [
      { season: season.withNextYear },
      { season: season.fullYear },
      { season: season.previousChapter },
      { season: season.lastYear },
    ],
  })
    .select("-_id -__v -legend")
    .lean();
};

export const getMatchWithLeagueId = async (
  leagueId,
  season,
  options = { page: 1, limit: 10 },
) => {
  return Match.find({
    leagueId: Number(leagueId),
    $or: [
      { season: season.withNextYear },
      { season: season.fullYear },
      { season: season.previousChapter },
      { season: season.lastYear },
    ],
  })
    .select("-_id -__v -pageUrl")
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .lean();
};

export const getPlayOffWithLeagueId = async (leagueId, season) => {
  return Playoff.findOne({
    leagueId: Number(leagueId),
    $or: [
      { season: season.withNextYear },
      { season: season.fullYear },
      { season: season.previousChapter },
      { season: season.lastYear },
    ],
  })
    .select("-_id -__v -pageUrl")
    .lean();
};

export const getLeagueDetailWithId = async (leagueId, season) => {
  return LeagueDetail.findOne({
    leagueId: Number(leagueId),
    $or: [
      { season: season.withNextYear },
      { season: season.fullYear },
      { season: season.previousChapter },
      { season: season.lastYear },
    ],
  })
    .select("-_id -__v -allAvailableSeasons")
    .lean();
};
