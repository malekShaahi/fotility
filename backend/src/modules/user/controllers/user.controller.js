import { processAvatar } from "../services/profile.service.js";
import {
  getUserById,
  updateUserById,
  deleteUserById,
  getAllUsers,
  findByIdOrName,
  toggleUserBan,
  getUserSessions,
  removeUserSession,
  updateUserFields,
  activeTheme,
} from "../services/user.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";
import { getIO } from "../../../websocket/index.js";
// Get Me
export const getMe = catchAsync(async (req, res) => {
  const userId = req.user;

  // find the user
  const user = await getUserById(userId._id, {
    select:
      "email name players role status teams userPic xp level createdAt isEmailVerified",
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

  const updateUser = await updateUserById(userObject._id, req.body);

  const io = getIO();

  io.of("/profile").to(`user-${userObject._id}`).emit("update_me", {
    name: updateUser.name,
    email: updateUser.email,
  });

  return res.status(200).json({ status: "success", updateUser });
});

// Delete Me

export const deleteMe = catchAsync(async (req, res) => {
  const userObject = req.user;

  await deleteUserById(userObject._id);

  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return res.status(200).json({ status: "success", message: "User deleted" });
});

// Admin access logic

// Get All Users
export const getAllUser = catchAsync(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  const user = await getAllUsers({ page, limit });

  return res.status(200).json({ status: "success", user });
});

// Get Users With Id And Name
export const getUser = catchAsync(async (req, res) => {
  const { id, name } = req.body;

  const user = await findByIdOrName({ id, name });

  return res.status(200).json({ status: "success", user });
});

// Ban user
export const banUser = catchAsync(async (req, res) => {
  const { id } = req.params;

  const user = await toggleUserBan(id);

  const status = user.status === "banned" ? true : false;

  const io = getIO();
  io.of("/admin").emit("ban_status", {
    banStatus: status,
    userStatus: user.status,
  });

  return res.status(200).json({
    status: "success",
    message: `User ${user.status} successfully`,
  });
});

// update user
export const updateUserWithId = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { name, email, role } = req.body || {};

  const user = await updateUserById(id, { name, email, role });

  if (!user) throw new ApiError(400, "Error in update user");

  const io = getIO();

  io.of("/admin").emit("update_user_by_admin", {
    name: user.name,
    banStatus: user.status,
    role: user.role,
    email: user.email,
  });

  return res.status(200).json({
    status: "success",
    user,
  });
});

// get all sessions
export const getAllSessions = catchAsync(async (req, res) => {
  const user = req.user;

  const userSessions = await getUserSessions(user._id);

  return res.status(200).json({ status: "success", userSessions });
});

// Remove Session with id
export const removeSession = catchAsync(async (req, res) => {
  const { session } = req.params;
  const user = req.user;

  const userDoc = await removeUserSession(session, user._id);

  if (!userDoc) throw new ApiError(400, "Remove session field");

  const io = getIO();

  io.of("/profile").to(`user-${user._id}`).emit("delete_session", {
    sessions: userDoc.sessions,
  });

  io.of("/profile")
    .in(`session-${req.params.session}`)
    .disconnectSockets(false);

  return res
    .status(200)
    .json({ status: "success", message: "session remove successful" });
});

// upload file
export const uploadImageProfile = catchAsync(async (req, res) => {
  const user = req.user;

  const file = req.file;

  if (!file) throw new ApiError(400, "please upload file");

  const avatar = await processAvatar(file, user._id);

  if (!avatar) throw new ApiError(400, "error in process image");

  const userObj = await updateUserFields(user._id, {
    userPic: avatar.filename,
  });

  const io = getIO();

  io.of("/profile")
    .to(`user-${user._id}`)
    .emit("change_profile", {
      avatar: `${avatar.filename}?v=${Math.floor(Math.random() * 100)}`,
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
  const user = req.user;
  // 2 => get name of theme
  const { name } = req.params;

  await activeTheme(name, user._id);

  // 6 => send response
  return res
    .status(200)
    .json({ status: "success", message: "successful theme chanage" });
});

// delete theme
export const deleteTheme = catchAsync(async (req, res) => {
  const userObj = req.user;

  const user = await updateUserFields(userObj._id, {
    $set: {
      theme: null,
    },
  });

  if (!user) throw new ApiError(404, "User not found");

  return res
    .status(200)
    .json({ status: "success", message: "Theme removed successfully" });
});
