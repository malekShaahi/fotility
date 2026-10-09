import httpStatus from "http-status";
import {
  login,
  register,
  logout,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendEmail,
} from "../services/auth.service.js";
import {
  getUserById,
  getUserByEmail,
} from "../../user/services/user.service.js";
import User from "../../user/models/User.js";
import ApiError from "../../../core/errors/ApiError.js";
import { getIO } from "../../../websocket/index.js";
import catchAsync from "../../../core/utils/catchAsync.js";

// register user controller
export const registerController = catchAsync(async (req, res) => {
  const { name, email, password, passwordConfrim } = req.body;

  await register({ name, email, password, passwordConfrim });

  return res
    .status(201)
    .json({ status: "success", message: "sened verify link on your email" });
});

// login logic

export const loginController = catchAsync(async (req, res) => {
  const { identifier, password } = req.body;

  const { user, token, sessions } = await login({ identifier, password }, req);

  const io = getIO();

  io.of("/profile").to(`user-${user._id}`).emit("sessions_onlogin", {
    sessions: sessions,
  });

  // send token to cookie
  return res
    .cookie("token", token, {
      httpOnly: true,
      sameSite: "none",
      secure: true,
      maxAge: 80 * 24 * 60 * 60 * 1000,
    })
    .json({ status: "success", message: `Welcome Back ${user.name}`, token });
});

export const logoutController = catchAsync(async (req, res) => {
  const token = req.cookies.token || req.headers.authorization.split(" ")[1];
  const userDoc = await logout(req.user._id, token);

  res.clearCookie("token");

  const io = getIO();
  io.of("/profile").to(`user-${req.user._id}`).emit("logout_sessions", {
    sessions: userDoc.sessions,
  });

  return res.status(httpStatus.NO_CONTENT).send();
});

export const changePasswordController = catchAsync(async (req, res) => {
  const { oldPassword, newPassword, passwordConfrim } = req.body;

  const token = req.cookies.token || req.headers.authorization.split(" ")[1];

  const user = await getUserById(req.user._id, { select: "+password" });

  await changePassword(
    { oldPassword, newPassword, passwordConfrim },
    user,
    token,
  );

  return res
    .status(200)
    .json({ status: "success", message: "Password changed sucessfuly" });
});

// Forgot password logic
export const forgotPasswordController = catchAsync(async (req, res) => {
  const { email } = req.body;

  const user = await getUserByEmail(email);

  if (!user || user.status === "deleted")
    throw new ApiError(httpStatus.BAD_REQUEST, "not found this user");

  // check user id banned
  if (user.isBan) throw new ApiError(httpStatus.FORBIDDEN, "Account banned");

  await forgotPassword(user, email);

  res.status(200).json({
    status: "success",
    message: "Password reset details sent to your email",
  });
});

// Rest password logic
export const resetPasswordController = catchAsync(async (req, res) => {
  const { password, passwordConfrim } = req.body;

  const { token } = req.params;

  await resetPassword({ password, passwordConfrim }, token);

  return res
    .status(200)
    .json({ status: "success", message: "Password reset successful" });
});

// verify-email
export const verifyEmailController = catchAsync(async (req, res) => {
  const { token } = req.params;

  const { user, loginToken } = await verifyEmail(token, req);

  // remove sessionToken from response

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
    .json({ status: "success", message: "Welcome", userObj });
});

// resend verify-email
export const resendEmailController = catchAsync(async (req, res) => {
  const { email } = req.body;

  const user = await getUserByEmail(email);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.isEmailVerified) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email is already verified");
  }

  await resendEmail(user);

  return res
    .status(200)
    .json({ status: "success", message: "email send successful" });
});
