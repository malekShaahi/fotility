import crypto from "crypto";

export const hashData = (data) =>
  crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
