import jwt from "jsonwebtoken";
import crypto from "crypto";
import config from "../../../config/config.js";
import createHash from "../../../core/utils/crateHash.js";

export const signToken = (
  userId,
  expires = config.jwt.EXPIRES,
  secret = config.jwt.secret,
) => {
  return jwt.sign({ userId }, secret, {
    expiresIn: expires,
  });
};

export const hashToken = async (token) => {
  return await createHash(token);
};

export const generateToken = () => {
  return crypto.randomBytes(32).toString("hex");
};
