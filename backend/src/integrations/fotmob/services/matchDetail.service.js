import axios from "axios";
import fotmobClient from "../client.js";

const getMatchDetail = async (matchId, etag = "23w") => {
  const response = await fotmobClient.get(`/data/matchDetails`, {
    params: {
      matchId,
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

export default getMatchDetail;
