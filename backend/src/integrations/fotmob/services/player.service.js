import axios from "axios";
import fotmobClient from "../client.js";

const getPlayer = async (playerId, etag = "12ew") => {
  const response = await fotmobClient.get("/data/playerData", {
    params: {
      id: playerId,
    },
    headers: {
      "If-None-Match": etag,
    },
    validateStatus: (status) => status === 200 || status === 304,
  });

  return {
    data: [response.data],
    etag: response.headers.etag,
    notModified: response.status === 304,
  };
};

export default getPlayer;
