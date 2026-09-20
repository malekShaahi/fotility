import httpStatus from "http-status";
import ApiError from "../../../core/errors/ApiError.js";
import User from "../models/User.js";

export const getUserById = async (user, options = {}) => {
  let query = User.findById(user._id);

  if (options.select) {
    query = query.select(options.select);
  }

  if (options.populate) {
    query = query.populate(options.populate);
  }

  return await query;
};

export const updateUserById = async (userId, updateBody) => {
  const user = await getUserById(userId, {
    select: "name email role userPic status",
  });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "not found this user");

  if (updateBody.email && (await User.isEmailTaken(updateBody.email, userId)))
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");

  Object.assign(user, updateBody);

  await user.save();

  return user;
};
