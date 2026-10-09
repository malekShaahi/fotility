import httpStatus from "http-status";
import crypto from "crypto";
import ApiError from "../../../core/errors/ApiError.js";
import User from "../models/User.js";
import Theme from "../../theme/models/Theme.js";

export const getUserById = async (userId, options = {}) => {
  let query = User.findById(userId);

  if (options.select) {
    query = query.select(options.select);
  }

  if (options.populate) {
    query = query.populate(options.populate);
  }

  return await query;
};

export const getUserByIdentifier = async (identifier, options = {}) => {
  let query = User.findOne({
    $or: [{ name: identifier }, { email: identifier }],
  });

  if (query.select) query = query.select(options.select);

  if (query.populate) query = query.populate(options.populate);

  return await query;
};

export const isUserIdentifierTaken = async ({ name, email }) => {
  const emailTaken = await User.isEmailTaken(email);
  const nameTaken = await User.isNameTaken(name);

  return emailTaken || nameTaken;
};

export const createUser = async (body = {}) => {
  return await User.create;
};

export const getUserByEmail = async (email) => {
  return User.findOne({ email });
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

export const findByIdOrName = async ({ id, name }) => {
  const conditions = [];

  if (id) {
    conditions.push({ _id: id });
  }

  if (name) {
    conditions.push({ name });
  }

  if (!conditions.length) throw new ApiError(400, "Please provide id or name");

  const user = await User.findOne({
    $or: conditions,
  })
    .select("name email sessions")
    .lean();

  if (!user)
    throw new ApiError(httpStatus.NOT_FOUND, "Not found any user with this id");

  return user;
};

export const toggleUserBan = async (id) => {
  const user = await getUserById(id);

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  user.status =
    user.status === "banned"
      ? (user.status = "active")
      : (user.status = "banned");

  const message = user.status === "banned" ? "banned" : "unbanned";

  return await user.save({ validateBeforeSave: false });
};

export const getUserSessions = async (id) => {
  const user = await getUserById(id, {
    select: "-sessions.createdAt",
  });

  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");

  return user.sessions;
};

export const removeUserSession = async (sessionId, userId) => {
  return await User.findOneAndUpdate(
    {
      _id: userId,
      "sessions._id": sessionId,
    },
    {
      $pull: {
        sessions: {
          _id: sessionId,
        },
      },
    },
    { returnDocument: "after" },
  );
};

export const updateUserFields = async (userId, data) => {
  return await User.findByIdAndUpdate(userId, data, {
    returnDocument: "after",
  });
};

export const activeTheme = async (themeName, userId) => {
  const theme = await Theme.findOne({ themeName });

  if (!theme)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "The requested theme name was not found.",
    );

  const user = await updateUserFields(userId, {
    $set: {
      theme: theme._id,
    },
  });

  if (!user)
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "There was a problem retrieving the user.",
    );

  return user;
};
