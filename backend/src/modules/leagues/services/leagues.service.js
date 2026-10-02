import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Match from "../../matches/models/Match.js";
import Playoff from "../../matches/models/Playoff.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";

export const getAllLeague = async (season) => {
  return LeagueDetail.find({
    $or: [{ season: season.withNextYear }, { season: season.fullYear }],
  })
    .select("-_id -__v -allAvailableSeasons")
    .lean();
};

export const getTableWithLeagueId = async (leagueId, season) => {
  return Table.findOne({
    leagueId,
    $or: [{ season: season.withNextYear }, { season: season.fullYear }],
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
    leagueId,
    $or: [{ season: season.withNextYear }, { season: season.fullYear }],
  })
    .select("-_id -__v -pageUrl")
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .lean();
};

export const getPlayOffWithLeagueId = async (leagueId, season) => {
  return Playoff.findOne({
    leagueId,
    $or: [{ season: season.withNextYear }, { season: season.fullYear }],
  })
    .select("-_id -__v -pageUrl")
    .lean();
};

export const getLeagueDetailWithId = async (leagueId, season) => {
  return LeagueDetail.findOne({
    leagueId,
    $or: [{ season: season.withNextYear }, { season: season.fullYear }],
  })
    .select("-_id -__v -allAvailableSeasons")
    .lean();
};
