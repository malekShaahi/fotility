import jwt from "jsonwebtoken";
import User from "../models/User.js";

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

    const createUser = await User.create({
      name: username,
      email,
      password,
      passwordConfrim,
    });

    const token = signToken(createUser._id);

    return res
      .status(201)
      .json({ status: "success", message: "Welcome", createUser, token });
  } catch (error) {
    console.error(`Create User Error: ${error.message}`);
    res.status(500).json({ status: "error", message: error.message });
  }
};
