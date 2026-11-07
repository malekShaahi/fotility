import mongoose from "mongoose";
import TeamInfo from "../models/TeamInfo.js";
import Team from "../models/Team.js";
import User from "../../user/models/User.js";
import getTeamData from "../../../integrations/fotmob/services/teams.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import { teamInfoMapper } from "../mappers/teamMappers.js";
import { redisClient } from "../../../redis/cleint.js";

const TEAM_CACHE_TTL_SECONDS = 3 * 60 * 60;

export const getTeamById = async (teamId) => {
  const redisTeamKey = `redis:teamInfo:${teamId}`;
  const cachedTeam = await redisClient.get(redisTeamKey);
  if (cachedTeam) return JSON.parse(cachedTeam);

  let teamDoc = await TeamInfo.findOne({ id: teamId }).lean();

  if (!teamDoc) {
    const dataFromFotmob = await getTeamData(teamId);

    if (!dataFromFotmob) throw new ApiError(404, "not found this palyer");

    const mappedFotmobData = teamInfoMapper(dataFromFotmob[0]);

    await Team.create(dataFromFotmob);
    teamDoc = await TeamInfo.create(mappedFotmobData);
  }

  await redisClient.setEx(
    redisTeamKey,
    TEAM_CACHE_TTL_SECONDS,
    JSON.stringify(teamDoc),
  );

  return teamDoc;
};

export const getTeamDetailById = async (teamId) => {
  const redisTeamKey = `redis:team:${teamId}`;
  const cachedTeam = await redisClient.get(redisTeamKey);
  if (cachedTeam) return JSON.parse(cachedTeam);

  let teamDoc = await Team.findOne({ "details.id": teamId }).lean();

  if (!teamDoc) {
    const dataFromFotmob = await getTeamData(teamId);

    if (!dataFromFotmob) throw new ApiError(404, "not found this palyer");

    const mappedFotmobData = teamInfoMapper(dataFromFotmob[0]);

    await TeamInfo.create(mappedFotmobData);
    teamDoc = await Team.create(dataFromFotmob);
  }

  await redisClient.setEx(
    redisTeamKey,
    TEAM_CACHE_TTL_SECONDS,
    JSON.stringify(teamDoc),
  );

  return teamDoc;
};

export const followTeam = async (teamId, userId) => {
  let transactionStarted = false;
  const session = await mongoose.startSession();

  try {
    const team = await getTeamById(teamId);
    if (!team) throw new ApiError(404, "Not found this team");

    session.startTransaction();
    transactionStarted = true;

    await Team.findOneAndUpdate(
      { "details.id": teamId },
      { $addToSet: { followUser: userId } },
      { session, returnDocument: "after" },
    );

    await User.findByIdAndUpdate(
      userId,
      { $addToSet: { teams: team._id } },
      { session },

      await session.commitTransaction(),
    );
  } catch (error) {
    if (transactionStarted) await session.abortTransaction();

    throw error;
  } finally {
    session.endSession();
  }
};

export const unFollowTeam = async (teamId, userId) => {
  let transactionStarted = false;
  const session = await mongoose.startSession();

  try {
    const checkTeam = await TeamInfo.findOne({ id: teamId }).lean();
    if (!checkTeam) throw new ApiError(404, "Not found this team");

    session.startTransaction();
    transactionStarted = true;

    await Team.findOneAndUpdate(
      { "details.id": teamId },
      { $pull: { followUser: userId } },
      { session, returnDocument: "after" },
    );

    await User.findByIdAndUpdate(
      userId,
      { $pull: { teams: checkTeam._id } },
      { session },
    );

    await session.commitTransaction();
  } catch (error) {
    if (transactionStarted) await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};
