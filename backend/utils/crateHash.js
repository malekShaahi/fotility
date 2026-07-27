import crypto from "crypto";

const createHash = async (token) =>
  await crypto.createHash("sha256").update(token).digest("hex");

export default createHash;
