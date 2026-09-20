import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Match from "../../matches/models/Match.js";
import Prediction from "../../matches/models/Prediction.js";
import Theme from "../../theme/models/Theme.js";
import { processAvatar } from "../services/profile.service.js";
import { getUserById, updateUserById } from "../services/user.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";
// Get Me
export const getMe = catchAsync(async (req, res) => {
  const userId = req.user;

  if (!userId) throw new ApiError(401, "User not loged in");

  // find the user
  const user = await getUserById(userId, {
    select: "email name players role status teams userPic xp level createdAt",
    populate: [
      {
        path: "players",
        select: "name playerIcon id",
      },
      {
        path: "teams",
        select: "name primaryLeagueName id",
      },
      {
        path: "theme",
        select: "-_id -__v",
      },
    ],
  });

  return res.status(200).json({ status: "success", user });
});

// Update Me
export const updateMe = catchAsync(async (req, res) => {
  const userObject = req.user;
  if (!userObject) throw new ApiError(400, "not found this user");

  const allowedFields = ["email", "name"];

  const updateBody = Object.fromEntries(
    Object.entries(req.body).filter(
      ([key, value]) => allowedFields.includes(key) && value !== undefined,
    ),
  );

  const updateUser = await updateUserById(userObject._id, updateBody);

  return res.status(200).json({ status: "success", updateUser });
});

// Delete Me

export const deleteMe = catchAsync(async (req, res) => {
  const userObject = req.user;
  if (!userObject) throw new ApiError(400, "not found this user");

  const findUser = await User.findByIdAndUpdate(userObject._id, {
    name: `deleted_${Date.now()}`,
    email: `deleted_${crypto.randomUUID()}@gmail.com`,
    password: await bcrypt.hash(crypto.randomUUID(), 12),
    userPic: "deleted-pic.png",
    status: "deleted",
  });
  if (!findUser) throw new ApiError(400, "error in delete user");

  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return res.status(204).json({ status: "success", message: "User deleted" });
});

// Admin access logic

// Get All Users
export const getAllUser = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const user = await User.find({
    status: { $in: ["active", "banned"] },
  })
    .select("-userPic -createdAt -updatedAt -__v -isDeleted")
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  if (user.length === 0) throw new ApiError(400, "not found user ");

  return res.status(200).json({ status: "success", user });
});
// Get Users With Id And Name
export const getUser = catchAsync(async (req, res) => {
  const { id, name } = req.body;

  const conditions = [];

  if (id) {
    conditions.push({ _id: id });
  }

  if (name) {
    conditions.push({ name });
  }

  if (!conditions.length) throw new ApiError(400, "Please provide id or name");

  const user = await User.findOne({
    $or: conditions,
  })
    .select("name email sessions")
    .lean();

  if (!user) throw new ApiError(400, "Not found any user with this id");

  return res.status(200).json({ status: "success", user });
});

// Ban user
export const banUser = catchAsync(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);

  user.status === "banned"
    ? (user.status = "active")
    : (user.status = "banned");

  const msg = user.status === "banned" ? "banned" : "unbanned";

  await user.save({ validateBeforeSave: false });
  if (!user) throw new ApiError(400, "Error in banned user");

  return res.status(200).json({
    status: "success",
    message: `User ${msg} successfully`,
  });
});

// update user
export const updateUserWithId = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { name, email, role, ban } = req.body || {};

  const user = await User.findByIdAndUpdate(
    id,
    {
      name,
      email,
      role,
      isBan: ban,
    },
    { returnDocument: "after" },
  );

  if (!user) throw new ApiError(400, "Error in update user");

  return res.status(200).json({
    status: "success",
    user,
  });
});

// get all sessions
export const getAllSessions = catchAsync(async (req, res) => {
  const { id } = req.user;
  if (!id) throw new ApiError(403, "Unauthorized");

  const user = await User.findById(id).select("-sessions.createdAt");
  if (!user) throw new ApiError(400, "User not found");

  const userSessions = user.sessions;

  return res.status(200).json({ status: "success", userSessions });
});

// Remove Session with id
export const removeSession = catchAsync(async (req, res) => {
  const { session } = req.params;
  const user = await User.findOneAndUpdate(
    { "sessions._id": session },
    {
      $pull: {
        sessions: {
          _id: session,
        },
      },
    },
  );

  if (!user) throw new ApiError(400, "Remove session field");

  return res
    .status(200)
    .json({ status: "success", message: "session remove successful" });
});

// upload file
export const uploadImageProfile = catchAsync(async (req, res) => {
  const userId = req.user;

  const file = req.file;

  if (!file) throw new ApiError(400, "please upload file");

  const avatar = await processAvatar(file, userId._id);

  if (!avatar) throw new ApiError(400, "error in process image");

  await User.findByIdAndUpdate(userId._id, {
    userPic: avatar.filename,
  });

  return res.status(200).json({
    status: "success",
    message: "successful update profile",
    avatar: avatar.filename,
  });
});

// change theme
export const setActiveTheme = catchAsync(async (req, res) => {
  // 1 => get user body
  const userId = req.user;
  // 2 => get name of theme
  const { name } = req.params;
  // 3 => find the theme with name
  const theme = await Theme.findOne({ themeName: name }).lean();

  if (!theme) throw new ApiError(404, "Theme not found");

  // 4 => Removeing the pervious theme AND  5 => set to active new theme
  const user = await User.findByIdAndUpdate(
    userId._id,
    {
      $set: {
        theme: theme._id,
      },
    },
    { returnDocument: "after" },
  );

  if (!user) throw new ApiError(400, "error to update user");

  // 6 => send response
  return res
    .status(200)
    .json({ status: "success", message: "successful theme chanage" });
});

// delete theme
export const deleteTheme = catchAsync(async (req, res) => {
  const userObj = req.user;

  const user = await User.findByIdAndUpdate(userObj._id, {
    $set: {
      theme: null,
    },
  });

  if (!user) throw new ApiError(400, "error to update user");

  return res
    .status(200)
    .json({ status: "success", message: "successful removed theme" });
});
