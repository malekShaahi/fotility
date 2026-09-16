import Fuse from "fuse.js";
import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../../matches/models/Table.js";
import Match from "../../matches/models/Match.js";
import PlayOffs from "../../matches/models/Playoff.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const getLeagues = catchAsync(async (req, res) => {
  const leagueData = await League.find().select("-_id -__v").lean();

  if (leagueData.length === 0) throw new ApiError(404, "not found any league");

  return res.status(200).json({ status: "success", leagueData });
});

export const getLeagueDetail = catchAsync(async (req, res) => {
  const { page, limit } = req.query;

  const id = req.params.id;
  const [tableData, matchData, playOffsData, leagueDetailData] =
    await Promise.all([
      Table.findOne({ leagueId: id }).select("-_id -__v -legend").lean(),
      Match.find({ leagueId: id })
        .select("-_id -__v -pageUrl")
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      PlayOffs.findOne({ leagueId: id }).select("-_id -__v -pageUrl").lean(),
      LeagueDetail.findOne({ leagueId: id })
        .select("-_id -__v -allAvailableSeasons")
        .lean(),
    ]);

  if (!tableData || !matchData || !leagueDetailData) {
    throw new ApiError(404, "League data not found");
  }
  const enricher = new MatchDataEnricher();
  const matches = await enricher.attachTeams(matchData);

  return res.status(200).json({
    status: "success",
    resualt: {
      tableData,
      matchData: matches,
      playOffsData,
      leagueDetailData,
    },
  });
});
