import { updateLeagues } from "../sync/league.sync.js";
import updateLogo from "../sync/matchImage.sync.js";
import {
  updateAllLeaguesDetails,
  updateLeagueDetail,
} from "../sync/leagueDetail.sync.js";
import {
  updateMatches20D,
  updateMatchDitail,
} from "../sync/matchDetail.sync.js";
import catchAsync from "../core/utils/catchAsync.js";

// 1) update all leagues
export const updateAllLeagues = catchAsync(async (req, res) => {
  await updateLeagues();

  return res
    .status(200)
    .json({ status: "success", message: "All leagues updated" });
});

// 2) update leagueDetail
export const syncLeagueDetail = catchAsync(async (req, res) => {
  await updateAllLeaguesDetails();
  // await updateLogo();

  return res
    .status(200)
    .json({ status: "success", message: "All league detail updated" });
});
// 3) update leagueDetail with id

export const syncLeagueDetailWithId = catchAsync(async (req, res) => {
  const { leagueId } = req.params;
  await updateLeagueDetail(leagueId);

  return res
    .status(200)
    .json({ status: "success", message: `league ${leagueId} updated` });
});

// 4) update matches detail

export const syncMatchDetail = catchAsync(async (req, res) => {
  await updateMatches20D();

  return res
    .status(200)
    .json({ status: "success", message: `Updated all matches detail` });
});
