import {
  followTeam,
  unFollowTeam,
  getTeamDetailById,
} from "../services/team.service.js";
import TeamInfo from "../models/TeamInfo.js";
import Team from "../models/Team.js";
import User from "../../user/models/User.js";
import getTeamData from "../../../integrations/fotmob/services/teams.service.js";
import { teamInfoMapper } from "../mappers/teamMappers.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const followTeamController = catchAsync(async (req, res) => {
  const { teamId } = req.params;

  const user = req.user;

  await followTeam(teamId, user._id);

  return res
    .status(200)
    .json({ status: "success", message: `Followed team ${teamId}` });
});
export const unFollowTeamController = catchAsync(async (req, res) => {
  const { teamId } = req.params;

  const user = req.user;

  await unFollowTeam(teamId, user._id);

  return res
    .status(200)
    .json({ status: "success", message: `Unfollow team ${teamId}` });
});

// get Team with id

export const getTeamWithId = catchAsync(async (req, res) => {
  const { id } = req.params;

  const team = await getTeamDetailById(id);

  return res.status(200).json({ status: "success", team });
});
