import User from "../models/User.js";
import crypto from "crypto";
import bcrypt from "bcryptjs";
// Get Me
export const getMe = async (req, res) => {
  try {
    const userId = req.user;

    if (!userId)
      return res
        .status(401)
        .json({ status: "fail", message: "User not loged in" });

    // find the user
    const user = await User.findById(userId._id).select(
      "-__v -createdAt -updatedAt",
    );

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

    const { email, name } = req.body;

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
      isDeleted: true,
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
    console.log(`Update user error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
