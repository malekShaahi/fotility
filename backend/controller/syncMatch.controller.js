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

// 1) update all leagues
export const updateAllLeagues = async (req, res) => {
  try {
    await updateLeagues();

    return res
      .status(200)
      .json({ status: "success", message: "All leagues updated" });
  } catch (error) {
    console.log(`update all leagues error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// 2) update leagueDetail
export const syncLeagueDetail = async (req, res) => {
  try {
    await updateAllLeaguesDetails();
    // await updateLogo();

    return res
      .status(200)
      .json({ status: "success", message: "All league detail updated" });
  } catch (error) {
    console.log(`update leagues detail error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
// 3) update leagueDetail with id

export const syncLeagueDetailWithId = async (req, res) => {
  const { leagueId } = req.params;
  try {
    await updateLeagueDetail(leagueId);

    return res
      .status(200)
      .json({ status: "success", message: `league ${leagueId} updated` });
  } catch (error) {
    console.log(`update leagues ${leagueId} error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// 4) update matches detail

export const syncMatchDetail = async (req, res) => {
  try {
    await updateMatches20D();

    return res
      .status(200)
      .json({ status: "success", message: `Updated all matches detail` });
  } catch (error) {
    console.log(`update match detail error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
