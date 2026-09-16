import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../../modules/user/models/User.js";
import logger from "../../config/logger.js";
import config from "../../config/config.js";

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

    const decode = jwt.verify(token, config.jwt.secret);

    if (!decode)
      return res
        .status(401)
        .json({ status: "fail", message: "User not found" });

    // const userId = decode.userId;
    const user = await User.findById(decode.userId).select(
      "+sessions.tokenHash",
    );
    // hash token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    // check user exists
    if (!user)
      return res.status(401).json({ status: "fail", message: "Unauthorized" });
    // check user account is deleted
    if (user.status === "deleted")
      return res
        .status(403)
        .json({ status: "fail", message: "Account deleted" });
    if (!user.sessions.find((t) => t.tokenHash === hashedToken))
      // check token is valid
      return res.status(403).json({ status: "fail", message: "Token expired" });
    // check user is ban
    if (user.status === "banned")
      return res
        .status(403)
        .json({ status: "fail", message: "Account banned" });

    // send user object
    req.user = user;

    next();
  } catch (error) {
    logger.error(error, `Authicated Error:`);
    res.status(500).json({ status: "error", message: "invalid token" });
  }
};

export default isAuthicated;
