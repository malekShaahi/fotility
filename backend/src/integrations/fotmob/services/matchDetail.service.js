import axios from "axios";
import fotmobClient from "../client.js";

const getMatchDetail = async (matchId) => {
  const { data } = await fotmobClient.get(`/data/matchDetails`, {
    params: {
      matchId,
    },
  });
  return [data];
};

export default getMatchDetail;
