import jwt from "jsonwebtoken";
import { UAParser } from "ua-parser-js";
import crypto from "crypto";
import User from "../models/User.js";
import { sendEmail } from "../services/mail.service.js";
import { resetPasswordTemplate } from "../templates/resetPasswordTemplate.js";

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

    // get user data
    const userData = UAParser(req.headers["user-agent"]);

    const createUser = await User.create({
      name: username,
      email,
      password,
      passwordConfrim,
    });
    // create token
    const token = signToken(createUser._id);
    // Create session

    // hash token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // create sessions model
    createUser.sessions.push({
      tokenHash: hashedToken,
      browser: {
        name: userData.browser.name,
        version: userData.browser.version,
      },
      os: {
        name: userData.os.name,
      },
      device: {
        model: userData.device.type || "PC",
      },
      ip: req.ip,
    });

    await createUser.save({ validateBeforeSave: false });
    // send data to cookie
    return res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: false,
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
    if (user.isBan)
      return res
        .status(403)
        .json({ status: "fail", message: "Account banned" });
    // get user data
    const userData = UAParser(req.headers["user-agent"]);
    // send jwt token
    const token = signToken(user._id);
    // hash token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    // create sesssion data
    const sessionData = {
      tokenHash: hashedToken,
      browser: {
        name: userData.browser.name,
        version: userData.browser.version,
      },
      os: {
        name: userData.os.name,
      },
      device: {
        model: userData.device.type || "PC",
      },
      ip: req.ip,
    };
    await User.findByIdAndUpdate(user._id, {
      $push: { sessions: sessionData },
    });
    // send token to cookie
    return res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: false,
        maxAge: 80 * 24 * 60 * 60 * 1000,
      })
      .json({ status: "success", message: `Welcome Back ${user.name}`, token });
  } catch (error) {
    console.error(`login User Error: ${error.message}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};

export const logout = async (req, res) => {
  const token = req.cookies.token || req.headers.authorization.split(" ")[1];

  try {
    // hash token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // find user
    await User.findByIdAndUpdate(req.user._id, {
      $pull: {
        sessions: {
          tokenHash: hashedToken,
        },
      },
    });
    res.clearCookie("token");

    return res.status(200).json({
      status: "success",
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log(`Logout error: ${error.message}`);

    return res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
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
    user.sessions = [];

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
    // Send This to email
    const resetToken = await crypto.randomBytes(32).toString("hex");

    const hahsedToken = await crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const user = await User.findOne({ email });

    if (!user || user.isDeleted === true)
      return res
        .status(400)
        .json({ status: "fail", message: "not found this user" });
    // check user id banned
    if (user.isBan)
      return res
        .status(403)
        .json({ status: "fail", message: "Account banned" });

    // save hashedToken to db
    user.passwordResetToken = hahsedToken;
    user.passwordResetExpires = Date.now() + 15 * 60 * 1000;

    await user.save({ validateBeforeSave: false });

    const link = `${process.env.CLIENT_URL}reset-password/${resetToken}`;
    const sendLink = await sendEmail({
      to: email,
      subject: `Reset Password`,
      html: resetPasswordTemplate(link),
    });

    res.status(200).json({
      status: "success",
      message: "Password reset details sent to your email",
    });
  } catch (error) {
    console.log(`Send Link error: ${error.message}`);

    return res
      .status(502)
      .json({
        status: "error",
        message: "Error in sending email please try again",
      });
  }
};

// Rest password logic
export const resetPassword = async (req, res) => {
  const { password, passwordConfrim } = req.body;

  if (!password || !passwordConfrim)
    return res
      .status(400)
      .json({ status: "fail", message: "All fields are required" });

  try {
    const { token } = req.params;

    if (!token)
      return res
        .status(400)
        .json({ status: "fail", message: "please enter valid link" });

    // hash the token
    const hahsedToken = await crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      passwordResetToken: hahsedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user)
      return res.status(401).json({ status: "fail", message: "expired link" });

    user.password = password;
    user.passwordConfrim = passwordConfrim;
    // remove password token feilds
    user.passwordResetExpires = undefined;
    user.passwordResetToken = undefined;
    user.sessions = [];

    await user.save();

    return res
      .status(200)
      .json({ status: "success", message: "Password reset successful" });
  } catch (error) {
    console.log(`Reset password error ${error.message}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};
