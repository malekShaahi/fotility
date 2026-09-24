import axios from "axios";
import fotmobClient from "../client.js";

const getLeagueDetail = async (leagueId) => {
  const { data } = await fotmobClient.get("/data/leagues", {
    params: {
      id: leagueId,
    },
  });

  return data;
};

export default getLeagueDetail;
