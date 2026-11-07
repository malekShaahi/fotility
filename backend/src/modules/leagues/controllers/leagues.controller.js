import { getAllLeague } from "../services/leagues.service.js";
import { leagueDetails } from "../services/index.js";
import getSeason from "../../../core/utils/getSeason.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const getLeagues = catchAsync(async (req, res) => {
  const leagueData = await getAllLeague();

  if (!leagueData.length) throw new ApiError(404, "not found any league");
  res.set("Cache-Control", "public, max-age=15");
  return res.status(200).json({ status: "success", leagueData });
});

export const getLeagueDetail = catchAsync(async (req, res, next) => {
  const { page, limit } = req.query;
  const id = req.params.id;
  const season = getSeason(new Date());

  const data = await leagueDetails(id, season, { page, limit });

  res.set("Cache-Control", "public, max-age=15");
  return res.status(200).json({
    status: "success",
    resualt: {
      tableData: data.table,
      matchData: data.matches,
      playOffsData: data.playOff,
      leagueDetailData: data.leagueDetails,
    },
  });
});
