import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";

// create jwt
const signToken = (userId) =>
  jwt.sign({ userId }, process.env.SECRET_KEY, {
    expiresIn: process.env.EXPIRES,
  });
// register user controller
export const register = async (req, res) => {
  try {
    const { username, email, password, passwordConfrim } = req.body;

    if (!username || !email || !password || !passwordConfrim)
      return res
        .status(400)
        .json({ status: "fail", message: "please enter all required filedes" });

    // cheack user exists?
    const exists = await User.findOne({
      $or: [{ name: username }, { email }],
    });

    if (exists)
      return res.status(409).json({
        status: "fail",
        message: "this username or email already exists",
      });

    const createUser = await User.create({
      name: username,
      email,
      password,
      passwordConfrim,
    });

    const token = signToken(createUser._id);
    // send data to cookie
    return res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        maxAge: 80 * 24 * 60 * 60 * 1000,
      })
      .status(201)
      .json({ status: "success", message: "Welcome", createUser, token });
  } catch (error) {
    console.error(`Create User Error: ${error.message}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

// login logic

export const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password)
      return res
        .status(400)
        .json({ status: "fail", message: "please enter all required feildes" });

    // find a user with username/password
    const user = await User.findOne({
      $or: [
        { name: identifier.toLowerCase() },
        { email: identifier.toLowerCase() },
      ],
    }).select("+password");

    // cheack user exists and hashed password is correct
    if (!user || !(await user.correctPassword(password, user.password)))
      return res.status(401).json({
        status: "fail",
        message: "Invalid username/email or password",
      });
    // send jwt token
    const token = signToken(user._id);
    // send token to cookie
    return res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        maxAge: 80 * 24 * 60 * 60 * 1000,
      })
      .json({ status: "success", message: `Welcome Back ${user.name}`, token });
  } catch (error) {
    console.error(`login User Error: ${error.message}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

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

export const logout = (req, res) => {
  res.clearCookie("token");

  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
};

export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword, passwordConfrim } = req.body;

    // chack all feilds used
    if (!oldPassword || !newPassword || !passwordConfrim)
      return res
        .status(400)
        .json({ status: "fail", message: "All fields are required" });
    // chack newPassword === confrimPassword
    if (newPassword !== passwordConfrim)
      return res
        .status(400)
        .json({ status: "fail", message: "Passwords do not match" });
    // oldPassword !== newPassword
    if (oldPassword === newPassword)
      return res
        .status(400)
        .json({ status: "fail", message: "New password must be different" });
    // req include user Object
    if (!req.user)
      return res
        .status(400)
        .json({ status: "fail", message: "this user not found" });

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.correctPassword(oldPassword, user.password);
    // curent Password === hashed Password
    if (!isMatch)
      return res
        .status(401)
        .json({ status: "fail", message: "Current password is incorrect" });
    // Set new Password
    user.password = newPassword;
    user.passwordConfrim = passwordConfrim;

    // save user object
    await user.save();

    return res
      .status(200)
      .json({ status: "success", message: "Password changed sucessfuly" });
  } catch (error) {
    console.log(`Change password error: ${error.message}`);

    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Forgot password logic
export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email)
    return res
      .status(400)
      .json({ status: "fail", message: "email  is required" });

  try {
    const user = await User.findOne({ email });

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "not found this user" });

    const token = jwt.sign(
      { password: user.password },
      process.env.SECRET_KEY,
      { expiresIn: "15m" },
    );

    const link = `${process.env.CLIENT_URL}reset-password/${user._id}/${token}`;

    return res.status(200).json({
      status: "success",
      message: "Password reset details sent to your emai",
      link,
    });
  } catch (error) {
    console.log(`Forgot password Error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

// Rest password logic
export const resetPassword = async (req, res) => {
  const { password, passwordConfrim } = req.body;

  if (!password || !passwordConfrim)
    return res
      .status(400)
      .json({ status: "fail", message: "All fields are required" });

  if (password !== passwordConfrim)
    return res
      .status(400)
      .json({ status: "fail", message: "Passwords do not match" });

  try {
    const { userId, token } = req.params;

    if (!userId || !token)
      return res
        .status(400)
        .json({ status: "fail", message: "This link is not valid." });

    const user = await User.findById(userId);
    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "user not found" });

    // difine decoded
    let decoded;

    try {
      decoded = jwt.verify(token, process.env.SECRET_KEY);
    } catch (error) {
      return res
        .status(401)
        .json({ status: "fail", message: "This link has expired." });
    }
    if (decoded.password !== user.password)
      return res.status(400).json({ status: "fail", message: "invalid token" });

    user.password = password;
    user.passwordConfrim = passwordConfrim;

    await user.save();

    return res
      .status(200)
      .json({ status: "success", message: "Password reset successful'" });
  } catch (error) {
    console.log(`Reset password Error: ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
