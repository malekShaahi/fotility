import httpStatus from "http-status";
import {
  getUserByIdentifier,
  isUserIdentifierTaken,
  updateUserFields,
} from "../../user/services/user.service.js";
import { signToken, generateToken, hashToken } from "./token.service.js";
import { createSession } from "./session.service.js";
import User from "../../user/models/User.js";
import config from "../../../config/config.js";
import ApiError from "../../../core/errors/ApiError.js";
import { sendEmail } from "./mail.service.js";
import { resetPasswordTemplate } from "../../../templates/resetPasswordTemplate.js";
import verifyEmailTemplate from "../../../templates/verifyEmailTemplate.js";

export const login = async ({ identifier, password }, req) => {
  // 1 => find user
  const user = await getUserByIdentifier(identifier, { select: "+password" });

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
  const { sessions } = await createSession(user, token, req);

  // 8 => return data

  return {
    user,
    token,
    sessions,
  };
};

export const register = async ({ name, email, password, passwordConfrim }) => {
  // 1 => Checking for user existence
  const userExists = await isUserIdentifierTaken({ name: name, email });

  if (userExists)
    throw new ApiError(
      httpStatus.CONFLICT,
      "The name or email already exists; please enter valid information.",
    );
  // 2 => Generating a verification token
  const verificationToken = generateToken();
  // 3 => Hashing the token
  const hashedToken = await hashToken(verificationToken);
  const tokenDate = Date.now() + 15 * 60 * 1000;

  // 4 => Create User
  await User.create({
    name: name,
    email: email,
    password,
    isEmailVerified: false,
    isEmailVerifiedExpires: tokenDate,
    isEmailVerifiedToken: hashedToken,
  });
  // 5 => Generating a verification link
  const link = `${config.client.url}verify-email/${verificationToken}`;
  // 6 => Send email
  await sendEmail({
    to: email,
    subject: `Verify email`,
    html: verifyEmailTemplate(link),
  });

  // 7 => retrun result

  return "The email was sent successfully; please click the link provided.";
};

export const logout = async (user, token) => {
  // 1 => Hashing the token
  const hashedToken = await hashToken(token);
  // 2 => Find user by ID and remove the seesion
  return await updateUserFields(user, {
    $pull: {
      sessions: {
        tokenHash: hashedToken,
      },
    },
  });
};

export const changePassword = async (
  { oldPassword, newPassword, passwordConfrim },
  user,
  token,
) => {
  const isMatch = await user.correctPassword(oldPassword, user.password);
  // curent Password === hashed Password
  if (!isMatch)
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Current password is incorrect",
    );

  // create hash for token
  const currentTokenHash = await hashToken(token);

  // Set new Password
  user.password = newPassword;
  user.passwordConfrim = passwordConfrim;
  user.sessions = user.sessions.filter(
    (session) => session.tokenHash === currentTokenHash,
  );

  // save user object
  await user.save();
};

export const forgotPassword = async (user, email) => {
  const resetToken = generateToken();
  const hahsedToken = await hashToken(resetToken);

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
};

export const resetPassword = async ({ password, passwordConfrim }, token) => {
  // 1 => create hash for token
  const hashedToken = await hashToken(token);
  // 2 => find user with token
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });
  // 3 => checl token exists or valid
  if (!user) throw new ApiError(httpStatus.UNAUTHORIZED, "expired link");
  // 4 => update user document
  user.password = password;
  user.passwordConfrim = passwordConfrim;
  user.passwordResetExpires = undefined;
  user.passwordResetToken = undefined;
  user.sessions = [];
  // 5 => save change
  await user.save();
};

export const verifyEmail = async (token, req) => {
  // 1 => find user
  const user = await User.findOne({
    isEmailVerifiedToken: token,
    isEmailVerifiedExpires: { $gt: Date.now() },
  });

  if (!user)
    throw new ApiError(httpStatus.BAD_REQUEST, "invalid or expired token");
  // 2 => verify email
  user.isEmailVerified = true;
  user.isEmailVerifiedExpires = undefined;
  user.isEmailVerifiedToken = undefined;
  // 3 => create login token
  const loginToken = signToken(token);
  // 4 => create session
  const { session } = await createSession(user, loginToken, req, false);
  // 5 => push sessions
  user.sessions = user.sessions.push(session);
  // 6 => save user
  await user.save();
  // 7 => return response
  return {
    user,
    loginToken,
  };
};

export const resendEmail = async (user) => {
  // 1 => create token
  const token = generateToken();
  // 2 => hash token
  const hashedToken = await hashToken(token);
  // 3 => set new token and exp time
  user.isEmailVerifiedToken = hashedToken;
  user.isEmailVerifiedExpires = Date.now() + 15 * 60 * 1000;
  // 4 => save user
  await user.save();
  // 5 => craete link
  const link = `${config.client.url}verify-email/${token}`;
  // 6 => send email
  await sendEmail({
    to: user.email,
    subject: `verify email`,
    html: verifyEmailTemplate(link),
  });
};
