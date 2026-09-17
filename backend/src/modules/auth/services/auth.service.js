import httpStatus from "http-status";
import { signToken } from "./token.service.js";
import { createSession } from "./session.service.js";
import User from "../../user/models/User.js";
import config from "../../../config/config.js";
import ApiError from "../../../core/errors/ApiError.js";

export const login = async ({ identifier, password }, req) => {
  // 1 => find user
  const user = await User.findOne({
    $or: [
      { name: identifier.toLowerCase() },
      { email: identifier.toLowerCase() },
    ],
  }).select("+password");

  if (!user)
    throw new ApiError(httpStatus.NOT_FOUND, "This user was not found.");
  // 2 => check password
  if (await !user.correctPassword(password, user.password))
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Your password is incorrect; please try again.",
    );
  // 3 => check banned
  if (user.status === "banned")
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "This account has been suspended; please contact support for more information.",
    );
  // 4 => chcek email
  if (!user.isEmailVerified)
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Please verify your email and then proceed to log in.",
    );
  // 5 => check max sessions
  if (user.sessions.length >= Number(config.sessions.max))
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "You have reached the maximum number of users for this account; to proceed, please change your password or terminate one of the active sessions.",
    );
  // 6 => create jwt
  const token = signToken(user._id);
  // 7 => create sessions
  await createSession(user, token, req);

  // 8 => return data

  return {
    user,
    token,
  };
};
