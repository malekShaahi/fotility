import User from "../models/User.js";
import Match from "../models/Match.js";
import Prediction from "../models/Prediction.js";
import Theme from "../models/Theme.js";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { processAvatar } from "../services/image.service.js";
// Get Me
export const getMe = async (req, res) => {
  try {
    const userId = req.user;

    if (!userId)
      return res
        .status(401)
        .json({ status: "fail", message: "User not loged in" });

    // find the user
    const user = await User.findById(userId._id)
      .select("email name players role status teams userPic xp level createdAt")
      .populate("players", "name playerIcon id")
      .populate("teams", "name primaryLeagueName id")
      .populate("theme", "-_id -__v");

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "not found this user" });

    return res.status(200).json({ status: "success", user });
  } catch (error) {
    console.log(`Get Me Error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Update Me
export const updateMe = async (req, res) => {
  try {
    const userObject = req.user;
    if (!userObject)
      return res
        .status(400)
        .json({ status: "fail", message: "not found this user" });

    const { email, name } = req.body || {};

    const updateUser = await User.findByIdAndUpdate(
      userObject._id,
      {
        name,
        email,
      },
      { returnDocument: "after" },
    );

    if (!updateUser)
      return res.status(400).json({ status: "fail", message: "update error" });

    return res.status(200).json({ status: "success", updateUser });
  } catch (error) {
    console.log(`Update user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Delete Me

export const deleteMe = async (req, res) => {
  const userObject = req.user;
  if (!userObject)
    return res
      .status(400)
      .json({ status: "fail", message: "not found this user" });

  try {
    const findUser = await User.findByIdAndUpdate(userObject._id, {
      name: `deleted_${Date.now()}`,
      email: `deleted_${crypto.randomUUID()}@gmail.com`,
      password: await bcrypt.hash(crypto.randomUUID(), 12),
      userPic: "deleted-pic.png",
      status: "deleted",
    });
    if (!findUser)
      return res
        .status(400)
        .json({ status: "fail", message: "error in delete user" });

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    return res.status(204).json({ status: "success", message: "User deleted" });
  } catch (error) {
    console.log(`delete user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Admin access logic

// Get All Users
export const getAllUser = async (req, res) => {
  const { page, limit } = req.query;
  try {
    const user = await User.find({
      status: { $in: ["active", "banned"] },
    })
      .select("-userPic -createdAt -updatedAt -__v -isDeleted")
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    if (user.length === 0)
      return res
        .status(400)
        .json({ status: "fail", message: "not found user " });

    return res.status(200).json({ status: "success", user });
  } catch (error) {
    console.log(`get users error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
// Get Users With Id And Name
export const getUser = async (req, res) => {
  const { id, name } = req.body;

  try {
    const conditions = [];

    if (id) {
      conditions.push({ _id: id });
    }

    if (name) {
      conditions.push({ name });
    }

    if (!conditions.length)
      return res.status(400).json({
        status: 400,
        message: "Please provide id or name",
      });

    const user = await User.findOne({
      $or: conditions,
    })
      .select("name email sessions")
      .lean();

    if (!user)
      return res
        .status(400)
        .json({ status: 400, message: "Not found any user with this id" });

    return res.status(200).json({ status: "success", user });
  } catch (error) {
    console.log(`find by id user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Ban user
export const banUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);

    user.status === "banned"
      ? (user.status = "active")
      : (user.status = "banned");

    const msg = user.status === "banned" ? "banned" : "unbanned";

    await user.save({ validateBeforeSave: false });
    if (!user)
      return res
        .status(400)
        .json({ status: 400, message: "Error in banned user" });

    return res.status(200).json({
      status: "success",
      message: `User ${msg} successfully`,
    });
  } catch (error) {
    console.log(`Ban user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// update user
export const updateUserWithId = async (req, res) => {
  const { id } = req.params;
  try {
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

    if (!user)
      return res
        .status(400)
        .json({ status: 400, message: "Error in update user" });

    return res.status(200).json({
      status: "success",
      user,
    });
  } catch (error) {
    console.log(`Upate user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// get all sessions
export const getAllSessions = async (req, res) => {
  const { id } = req.user;
  if (!id)
    return res.status(403).json({ status: "fail", message: "Unauthorized" });

  try {
    const user = await User.findById(id).select("-sessions.createdAt");
    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "User not found" });

    const userSessions = user.sessions;

    return res.status(200).json({ status: "success", userSessions });
  } catch (error) {
    console.log(`Return user session error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Remove Session with id
export const removeSession = async (req, res) => {
  const { session } = req.params;
  try {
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

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "Remove session field" });

    return res
      .status(200)
      .json({ status: "success", message: "session remove successful" });
  } catch (error) {
    console.log(`Remove session error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// upload file
export const uploadImageProfile = async (req, res) => {
  const userId = req.user;

  try {
    const file = req.file;

    if (!file)
      return res
        .status(400)
        .json({ status: "fail", message: "please upload file" });
    const avatar = await processAvatar(file, userId._id);

    if (!avatar)
      return res
        .status(400)
        .json({ status: "fail", message: "error in process image" });

    await User.findByIdAndUpdate(userId._id, {
      userPic: avatar.filename,
    });

    return res.status(200).json({
      status: "success",
      message: "successful update profile",
      avatar: avatar.filename,
    });
  } catch (error) {
    console.log(`Profile upload error: ${error.message}`);
    return res.status(500).json({
      status: "error",
      message: "error in upload profile",
    });
  }
};

// change theme
export const setActiveTheme = async (req, res) => {
  try {
    // 1 => get user body
    const userId = req.user;
    // 2 => get name of theme
    const { name } = req.params;
    // 3 => find the theme with name
    const theme = await Theme.findOne({ themeName: name }).lean();

    if (!theme)
      return res
        .status(404)
        .json({ status: "fail", message: "Theme not found" });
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

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "error to update user" });
    // 6 => send response
    return res
      .status(200)
      .json({ status: "success", message: "successful theme chanage" });
  } catch (error) {
    console.log(`Set theme error: ${error.message}`);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// delete theme
export const deleteTheme = async (req, res) => {
  try {
    const userObj = req.user;

    const user = await User.findByIdAndUpdate(userObj._id, {
      $set: {
        theme: null,
      },
    });

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "error to update user" });

    return res
      .status(200)
      .json({ status: "success", message: "successful removed theme" });
  } catch (error) {
    console.log(`Set theme error: ${error.message}`);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// Prediction logic
export const predictionCreateMatch = async (req, res) => {
  try {
    const userId = req.user;
    const { homeScore, awayScore, matchId } = req.body;

    if (
      homeScore === undefined ||
      homeScore === null ||
      awayScore === undefined ||
      awayScore === null ||
      !Number.isInteger(homeScore) ||
      !Number.isInteger(awayScore) ||
      homeScore < 0 ||
      awayScore < 0
    )
      return res.status(400).json({
        status: "fail",
        message: "Scores must be non-negative integers.",
      });

    const match = await Match.findOne({ matchId });

    if (!match || match.started || match.cancelled || match.finished)
      return res.status(400).json({
        status: "fail",
        message: "This game was not found or has already started.",
      });

    await Prediction.create({
      userId,
      awayScore,
      homeScore,
      matchId,
    });

    return res.status(201).json({
      status: "success",
      message: "Your prediction has been successfully recorded.",
    });
  } catch (error) {
    console.log(`Prediction match create error: ${error.message}`);

    if (error.code === 11000) {
      return res.status(409).json({
        status: "fail",
        message: "You have already predicted this match.",
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};
