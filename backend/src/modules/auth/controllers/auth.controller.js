import jwt from "jsonwebtoken";
import { UAParser } from "ua-parser-js";
import crypto from "crypto";
import User from "../../user/models/User.js";
import config from "../../../config/config.js";
import { sendEmail } from "../../../services/mail.service.js";
import { resetPasswordTemplate } from "../../../templates/resetPasswordTemplate.js";
import verifyEmailTemplate from "../../../templates/verifyEmailTemplate.js";
import createHash from "../../../core/utils/crateHash.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

// create jwt
const signToken = (userId) =>
  jwt.sign({ userId }, config.jwt.secret, {
    expiresIn: config.jwt.EXPIRES,
  });

// get user ip from header
const getIp = (req) => {
  const forwardIp = req.headers["x-forwarded-for"];
  let ip = "";

  if (forwardIp) ip = forwardIp.split(",")[0].trim();

  return ip;
};
// register user controller
export const register = catchAsync(async (req, res) => {
  const { username, email, password, passwordConfrim } = req.body;

  if (!username || !email || !password || !passwordConfrim)
    throw new ApiError(400, "please enter all required filedes");

  // cheack user exists?
  const exists = await User.findOne({
    $or: [{ name: username }, { email }],
  });

  if (exists) throw new ApiError(409, "this username or email already exists");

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
  const link = `${config.client.url}verify-email/${emailToken}`;
  // send link on email
  await sendEmail({
    to: email,
    subject: `verify email`,
    html: verifyEmailTemplate(link),
  });

  return res
    .status(201)
    .json({ status: "success", message: "sened verify link on your email" });
});

// login logic

export const login = catchAsync(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password)
    throw new ApiError(400, "please enter all required feildes");

  // find a user with username/password
  const user = await User.findOne({
    $or: [
      { name: identifier.toLowerCase() },
      { email: identifier.toLowerCase() },
    ],
  }).select("+password");

  if (!user)
    throw new ApiError(404, "This user was not found please try again.");

  // just access to craete 4 sessions
  const MAX_SESSIONS = Number(config.sessions.max);

  if (user.sessions.length >= MAX_SESSIONS)
    throw new ApiError(400, "Maximum session limit reached");

  // cheack user exists and hashed password is correct
  if (!user || !(await user.correctPassword(password, user.password)))
    throw new ApiError(401, "Invalid username/email or password");

  if (user.status === "banned") throw new ApiError(403, "Account banned");

  // chcek user verfied email
  if (!user.isEmailVerified)
    throw new ApiError(403, "Please verify your email");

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
});

export const logout = catchAsync(async (req, res) => {
  const token = req.cookies.token || req.headers.authorization.split(" ")[1];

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
});

export const changePassword = catchAsync(async (req, res) => {
  const { oldPassword, newPassword, passwordConfrim } = req.body;

  // chack all feilds used
  if (!oldPassword || !newPassword || !passwordConfrim)
    throw new ApiError(400, "All fields are required");

  // chack newPassword === confrimPassword
  if (newPassword !== passwordConfrim)
    throw new ApiError(400, "Passwords do not match");

  // oldPassword !== newPassword
  if (oldPassword === newPassword)
    throw new ApiError(400, "New password must be different");

  // req include user Object
  if (!req.user) throw new ApiError(400, "this user not found");

  const user = await User.findById(req.user._id).select("+password");

  const isMatch = await user.correctPassword(oldPassword, user.password);
  // curent Password === hashed Password
  if (!isMatch) throw new ApiError(401, "Current password is incorrect");

  // Set new Password
  user.password = newPassword;
  user.passwordConfrim = passwordConfrim;
  user.sessions = [];

  // save user object
  await user.save();

  return res
    .status(200)
    .json({ status: "success", message: "Password changed sucessfuly" });
});

// Forgot password logic
export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;

  if (!email) throw new ApiError(400, "email  is required");

  // Send This to email
  const resetToken = await crypto.randomBytes(32).toString("hex");

  const hahsedToken = await createHash(resetToken);

  const user = await User.findOne({ email });

  if (!user || user.status === "deleted")
    throw new ApiError(400, "not found this user");

  // check user id banned
  if (user.isBan) throw new ApiError(403, "Account banned");

  // save hashedToken to db
  user.passwordResetToken = hahsedToken;
  user.passwordResetExpires = Date.now() + 15 * 60 * 1000;

  await user.save({ validateBeforeSave: false });

  const link = `${config.client.url}reset-password/${resetToken}`;
  await sendEmail({
    to: email,
    subject: `Reset Password`,
    html: resetPasswordTemplate(link),
  });

  res.status(200).json({
    status: "success",
    message: "Password reset details sent to your email",
  });
});

// Rest password logic
export const resetPassword = catchAsync(async (req, res) => {
  const { password, passwordConfrim } = req.body;

  if (!password || !passwordConfrim)
    throw new ApiError(400, "All fields are required");

  const { token } = req.params;

  if (!token) throw new ApiError(400, "please enter valid link");

  // hash the token
  const hahsedToken = await createHash(token);

  const user = await User.findOne({
    passwordResetToken: hahsedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) throw new ApiError(401, "expired link");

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
});

// verify-email
export const verifyEmail = catchAsync(async (req, res) => {
  const { token } = req.params;

  // get user data
  const userData = UAParser(req.headers["user-agent"]);
  // craete hash for find token in db
  const hahsedTokenEmail = await createHash(token);
  const user = await User.findOne({
    isEmailVerifiedToken: hahsedTokenEmail,
    isEmailVerifiedExpires: { $gt: Date.now() },
  });

  if (!user) throw new ApiError(400, "invalid or expired token");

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
});

// resend verify-email
export const resendEmail = catchAsync(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.isEmailVerified) {
    throw new ApiError(400, "Email is already verified");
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
  const link = `${config.client.url}verify-email/${token}`;

  await sendEmail({
    to: email,
    subject: `verify email`,
    html: verifyEmailTemplate(link),
  });

  return res
    .status(200)
    .json({ status: "success", message: "email send successful" });
});
