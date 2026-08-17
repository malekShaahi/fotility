import jwt from "jsonwebtoken";
import { UAParser } from "ua-parser-js";
import crypto from "crypto";
import User from "../models/User.js";
import { sendEmail } from "../services/mail.service.js";
import { resetPasswordTemplate } from "../templates/resetPasswordTemplate.js";
import verifyEmailTemplate from "../templates/verifyEmailTemplate.js";
import createHash from "../utils/crateHash.js";

// create jwt
const signToken = (userId) =>
  jwt.sign({ userId }, process.env.SECRET_KEY, {
    expiresIn: process.env.EXPIRES,
  });

// get user ip from header
const getIp = (req) => {
  const forwardIp = req.headerrs["x-forwarded-for"].split(",")[0].trim();
  let ip = "";

  if (forwardIp) ip = forwardIp;

  return ip;
};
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
    // create token for verfied a user
    const emailToken = crypto.randomBytes(32).toString("hex");
    // hash token for save in database
    const hashedTokenEmail = await createHash(emailToken);
    // time for use token
    const tokenDate = Date.now() + 15 * 60 * 1000;

    const createUser = await User.create({
      name: username,
      email,
      password,
      passwordConfrim,
      isEmailVerified: false,
      isEmailVerifiedExpires: tokenDate,
      isEmailVerifiedToken: hashedTokenEmail,
    });

    // create link for verify token
    const link = `${process.env.CLIENT_URL}verify-email/${emailToken}`;
    // send link on email
    await sendEmail({
      to: email,
      subject: `verify email`,
      html: verifyEmailTemplate(link),
    });

    return res
      .status(201)
      .json({ status: "success", message: "sened verify link on your email" });
  } catch (error) {
    console.error(`Create User Error: ${error.message}`);
    res.status(502).json({
      status: "error",
      message: "Error in sending email for verify please try again",
    });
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

    if (!user)
      return res.status(404).json({
        status: "fail",
        message: "This user was not found please try again.",
      });

    // just access to craete 4 sessions
    const MAX_SESSIONS = Number(process.env.MAX_SESSIONS);

    if (user.sessions.length >= MAX_SESSIONS)
      return res
        .status(400)
        .json({ status: "fail", message: "Maximum session limit reached" });
    // cheack user exists and hashed password is correct
    if (!user || !(await user.correctPassword(password, user.password)))
      return res.status(401).json({
        status: "fail",
        message: "Invalid username/email or password",
      });
    if (user.status === "banned")
      return res
        .status(403)
        .json({ status: "fail", message: "Account banned" });

    // chcek user verfied email
    if (!user.isEmailVerified)
      return res
        .status(403)
        .json({ status: "fail", message: "Please verify your email" });
    // get user data
    const userData = UAParser(req.headers["user-agent"]);
    // send jwt token
    const token = signToken(user._id);
    // hash token
    const hashedToken = await createHash(token);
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
      ip: getIp(req),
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
    const hashedToken = await createHash(token);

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

    const hahsedToken = await createHash(resetToken);

    const user = await User.findOne({ email });

    if (!user || user.status === "deleted")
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
    await sendEmail({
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

    return res.status(502).json({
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
    const hahsedToken = await createHash(token);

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

// verify-email
export const verifyEmail = async (req, res) => {
  const { token } = req.params;

  try {
    // get user data
    const userData = UAParser(req.headers["user-agent"]);
    // craete hash for find token in db
    const hahsedTokenEmail = await createHash(token);
    const user = await User.findOne({
      isEmailVerifiedToken: hahsedTokenEmail,
      isEmailVerifiedExpires: { $gt: Date.now() },
    });

    if (!user)
      return res
        .status(400)
        .json({ status: "fail", message: "invalid or expired token" });

    // create token for login
    const loginToken = signToken(user._id);

    // Create session
    // hash token for login
    const hashedToken = await createHash(loginToken);

    // create sessions model
    user.sessions.push({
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
      ip: getIp(req),
    });

    user.isEmailVerified = true;
    user.isEmailVerifiedExpires = undefined;
    user.isEmailVerifiedToken = undefined;

    await user.save({ validateBeforeSave: false });

    // remove sessionToken field

    const userObj = user.toObject();

    userObj.sessions.forEach((session) => delete session.tokenHash);

    // send data to cookie
    return res
      .cookie("token", loginToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 80 * 24 * 60 * 60 * 1000,
      })
      .status(200)
      .json({ status: "success", message: "Welcome", userObj, loginToken });
  } catch (error) {
    console.log(`verify error ${error.message}`);
    res
      .status(500)
      .json({ status: "error", message: "feild to verifay please try again " });
  }
};

// resend verify-email
export const resendEmail = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Email is already verified",
      });
    }
    // create token
    const token = crypto.randomBytes(32).toString("hex");
    // hash token
    const hashedToken = await createHash(token);
    // save data to db
    user.isEmailVerifiedToken = hashedToken;
    user.isEmailVerifiedExpires = Date.now() + 15 * 60 * 1000;

    // save data
    await user.save({ validateBeforeSave: false });
    // create link
    const link = `${process.env.CLIENT_URL}verify-email/${token}`;

    await sendEmail({
      to: email,
      subject: `verify email`,
      html: verifyEmailTemplate(link),
    });

    return res
      .status(200)
      .json({ status: "success", message: "email send successful" });
  } catch (error) {
    console.log(`resend link error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in resend email" });
  }
};
