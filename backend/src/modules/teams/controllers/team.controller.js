import TeamInfo from "../models/TeamInfo.js";
import Team from "../models/Team.js";
import User from "../../user/models/User.js";
import getTeamData from "../../../integrations/fotmob/services/teams.service.js";
import { teamInfoMapper } from "../mappers/teamMappers.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const followTeam = catchAsync(async (req, res) => {
  const { teamId } = req.params;

  const userId = req.user;

  let teamDoc = await TeamInfo.findOne({ id: teamId }).lean();
  if (!teamDoc) {
    // search from fotmob and return a team
    const dataFromFotmob = await getTeamData(teamId);
    //   fotmon return null or 404 send a error
    if (dataFromFotmob)
      return res
        .status(200)
        .json({ status: "success", message: "not found this palyer" });
    //   map data
    const mappedFotmobData = teamInfoMapper(dataFromFotmob);
    //   crate team and save data if not exists
    await Team.create(dataFromFotmob);
    teamDoc = await TeamInfo.create(mappedFotmobData);
  }

  await User.findByIdAndUpdate(userId._id, {
    $addToSet: { teams: teamDoc._id },
  });

  return res
    .status(200)
    .json({ status: "success", message: `Followed team ${teamDoc.name}` });
});
export const unFollowTeam = catchAsync(async (req, res) => {
  const { teamId } = req.params;

  const userId = req.user;

  let teamDoc = await TeamInfo.findOne({ id: teamId }).lean();
  if (!teamDoc) {
    // search from fotmob and return a team
    const dataFromFotmob = await getTeamData(teamId);
    //   fotmon return null or 404 send a error
    if (dataFromFotmob)
      return res
        .status(200)
        .json({ status: "success", message: "not found this palyer" });
    //   map data
    const mappedFotmobData = teamInfoMapper(dataFromFotmob);
    //   crate team and save data if not exists
    await Team.create(dataFromFotmob);
    teamDoc = await TeamInfo.create(mappedFotmobData);
  }

  await User.findByIdAndUpdate(userId._id, {
    $pull: { teams: teamDoc._id },
  });

  return res
    .status(200)
    .json({ status: "success", message: `Unfollow team ${teamDoc.name}` });
});

// get Team with id

export const getTeamWithId = catchAsync(async (req, res) => {
  const { id } = req.params;

  let team = await Team.findOne({ "details.id": id }).lean();

  if (!team) {
    // get data from fotmob

    const fotmonData = await getTeamData(id);
    if (!fotmonData)
      return res
        .status(200)
        .json({ status: "success", message: "not found this team" });
    const mappedData = teamInfoMapper(fotmonData);
    await TeamInfo.create(mappedData);
    team = await Team.create(fotmonData);
  }

  return res.status(200).json({ status: "success", team });
});
