import httpStatus from "http-status";
import crypto from "crypto";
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

export const deleteUserById = async (userId) => {
  const user = await getUserById(userId);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  user.name = `Deleted_${Date.now()}`;
  user.email = `deleted_${crypto.randomUUID()}@gmail.com`;
  user.password = await bcrypt.hash(crypto.randomUUID(), 12);
  user.userPic = `avatar/deleted.png`;
  user.status = "deleted";
  user.sessions = [];
  user.isEmailVerified = false;

  await user.save({ validateBeforeSave: false });
};

export const getAllUsers = async ({ page, limit }) => {
  return await User.find({
    status: { $in: ["active", "banned"] },
  })
    .select("-userPic -createdAt -updatedAt -__v -isDeleted")
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
};
