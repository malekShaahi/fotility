import catchAsync from "../../../core/utils/catchAsync.js";
import {
  findPlayerByName,
  findTeamByName,
  findMatchByName,
} from "../services/search.service.js";

export const search = catchAsync(async (req, res) => {
  const name = req.query.name?.trim();

  if (!name || name.length < 2) {
    return res.status(200).json({
      status: "success",
      players: [],
      teams: [],
      match: [],
    });
  }

  const [findPlayer, findTeam, findMatch] = await Promise.all([
    findPlayerByName(name),
    findTeamByName(name),
    findMatchByName(name),
  ]);

  return res
    .status(200)
    .json({ players: findPlayer, teams: findTeam, matches: findMatch });
});
