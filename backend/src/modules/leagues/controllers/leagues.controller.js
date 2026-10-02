import Fuse from "fuse.js";
import { getAllLeague } from "../services/leagues.service.js";
import { leagueDetails } from "../services/index.js";
import getSeason from "../../../core/utils/getSeason.js";
import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Match from "../../matches/models/Match.js";
import PlayOffs from "../../matches/models/Playoff.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const getLeagues = catchAsync(async (req, res) => {
  const season = getSeason(new Date());

  const leagueData = await getAllLeague(season);

  if (!leagueData.length) throw new ApiError(404, "not found any league");

  return res.status(200).json({ status: "success", leagueData });
});

export const getLeagueDetail = catchAsync(async (req, res, next) => {
  const { page, limit } = req.query;
  const id = req.params.id;
  const season = getSeason(new Date());

  const data = await leagueDetails(id, season, { page, limit });

  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(data.matches);

  return res.status(200).json({
    status: "success",
    resualt: {
      tableData: data.table,
      matchData: matches,
      playOffsData: data.playOff,
      leagueDetailData: data.leagueDetails,
    },
  });
});
