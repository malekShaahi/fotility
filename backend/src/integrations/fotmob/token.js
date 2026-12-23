import crypto from "node:crypto";

/**
 * FotMob "x-mas" token generation
 * ================================
 * Extracted from the client-side JS bundle (see backend/fotmob_api.js):
 *
 *   body    = { url, code, foo, buildTime }
 *   sign    = UPPERCASE(MD5( JSON.stringify(body) + HMAC_SECRET ))
 *   token   = base64( JSON.stringify({ body, signature: sign }) )
 *
 * The token must be re-generated per request because it is bound to the
 * exact request path (including query string) and to a valid `code`
 * (unix timestamp in ms). A stale/static token stops working.
 */

export const XMAS_FOO = "production:5ec475b1286e82c18ea3313636a44c9b4f19f69b";
export const XMAS_BUILD_TIME = "1797944522678";
export const XMAS_HMAC_SECRET =
  "377cc6e78cc6af741af83446add51bdb8713d5f532bfca529c35acf9ffec7646";
export const FOTMOB_CLIENT_SALT = "nnarbfotmob";

function md5Hex(data) {
  return crypto.createHash("md5").update(data, "utf-8").digest("hex").toUpperCase();
}

/**
 * Build the "x-mas" request token for a given API path.
 *
 * @param {string} url - full API path, e.g. "/api/data/matchDetails?matchId=123"
 * @param {number} [clockOffset=0] - ms to add to Date.now() when clock skew is detected
 * @returns {string} base64-encoded token
 */
export function generateXmasToken(url, clockOffset = 0) {
  const code = Date.now() + clockOffset;

  const body = {
    url,
    code,
    foo: XMAS_FOO,
    buildTime: XMAS_BUILD_TIME,
  };

  // NOTE: MD5 + UPPERCASE — exactly as in the original JS bundle
  const bodyJson = JSON.stringify(body);
  const signature = md5Hex(bodyJson + XMAS_HMAC_SECRET);

  const tokenObj = JSON.stringify({ body, signature });
  return Buffer.from(tokenObj, "utf-8").toString("base64");
}

/**
 * FotMob client header used by forms (x-fm-mt). Mirrors fotmob_api.js.
 * @returns {string} md5-based client id
 */
export function generateFotmobClientHeader() {
  const uid = crypto.randomUUID();
  return md5Hex(uid + FOTMOB_CLIENT_SALT);
}