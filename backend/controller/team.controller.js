import TeamInfo from "../models/TeamInfo.js";
import Team from "../models/Team.js";
import User from "../models/User.js";
import getTeamData from "../services/teams.service.js";
import { teamInfoMapper } from "../mappers/teamMappers.js";

export const followTeam = async (req, res) => {
  const { teamId } = req.params;

  try {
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
  } catch (error) {
    console.log(`Follow team error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in follow team" });
  }
};
export const unFollowTeam = async (req, res) => {
  const { teamId } = req.params;

  try {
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
  } catch (error) {
    console.log(`Follow team error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in follow team" });
  }
};

// get Team with id

export const getTeamWithId = async (req, res) => {
  const { id } = req.params;

  try {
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
  } catch (error) {
    console.log(`Get team error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in get team" });
  }
};
