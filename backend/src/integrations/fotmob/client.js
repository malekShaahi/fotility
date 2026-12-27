import axios from "axios";
import config from "../../config/config.js";
import { generateXmasToken } from "./token.js";

/**
 * FotMob REST client.
 *
 * The "x-mas" header is no longer hardcoded: it is generated dynamically for
 * every request via a request interceptor (see ./token.js). The token is bound
 * to the exact request path, so signing must happen per-call.
 */

let clockOffset = 0;

const fotmobClient = axios.create({
  baseURL: "https://www.fotmob.com/api",
  timeout: 15000,

  headers: {
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.5",

    "User-Agent":
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",

    ...(config.fotmob.cookie ? { Cookie: config.fotmob.cookie } : {}),
  },

  responseType: "json",
});

// Generate a fresh "x-mas" token for every outgoing request.
fotmobClient.interceptors.request.use((config) => {
  const fullUrl = axios.getUri(config);
  const url = new URL(fullUrl);
  // Token url must match the exact request path, e.g. /api/data/matchDetails?matchId=123
  const tokenPath = url.pathname + url.search;
  config.headers["X-Mas"] = generateXmasToken(tokenPath, clockOffset);
  return config;
});

// Clock-skew handling: if FotMob rejects the token as "code-expired",
// adjust the local clock offset and retry once (mirrors fotmob_api.js).
fotmobClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const rejected = error.response?.headers?.["x-mas-rejected"];
    const alreadyRetried = error.config?._xmasRetried;

    if (status === 401 && rejected === "code-expired" && !alreadyRetried) {
      const serverDate = error.response?.headers?.date;
      const serverTs = serverDate ? new Date(serverDate).getTime() : NaN;
      if (!Number.isNaN(serverTs)) {
        clockOffset = serverTs - Date.now();
        const retryConfig = { ...error.config, _xmasRetried: true };
        return fotmobClient.request(retryConfig);
      }
    }

    return Promise.reject(error);
  }
);

export default fotmobClient;