import jwt from "jsonwebtoken";
import User from "../models/User.js";

const isAuthicated = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token)
      return res.status(401).json({ status: "fail", message: "Unauthorized" });

    const decode = jwt.verify(token, process.env.SECRET_KEY);

    if (!decode)
      return res
        .status(401)
        .json({ status: "fail", message: "User not found" });

    // const userId = decode.userId;
    const user = await User.findById(decode.userId);

    if (!user)
      return res.status(401).json({ status: "fail", message: "Unauthorized" });
    if (user.isDeleted === true)
      return res
        .status(403)
        .json({ status: "fail", message: "Account deleted" });
    if (user.isBan === true)
      return res
        .status(403)
        .json({ status: "fail", message: "Account banned" });

    req.user = user;

    next();
  } catch (error) {
    console.log(`Authicated Error: ${error.message}`);
    res.status(500).json({ status: "error", message: "invalid token" });
  }
};

export default isAuthicated;
