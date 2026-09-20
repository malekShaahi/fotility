import { UAParser } from "ua-parser-js";
import User from "../../user/models/User.js";
import { hashToken } from "../services/token.service.js";

const getIp = (req) => {
  const forwardIp = req.headers["x-forwarded-for"];

  if (!forwardIp) return "";

  return forwardIp.split(",")[0].trim();
};

export const createSession = async (user, token, req, shouldSave = true) => {
  const userData = UAParser(req.headers["user-agent"]);

  const tokenHash = await hashToken(token);

  const session = {
    tokenHash,
    browser: {
      name: userData.browser.name,
      version: userData.browser.version,
    },
    os: {
      name: userData.os.name,
    },
    device: {
      model: userData.device.type || "PC",
    },
    ip: getIp(req),
  };

  if (shouldSave) {
    await User.findByIdAndUpdate(user._id, {
      $push: {
        sessions: session,
      },
    });
  }

  return session;
};
