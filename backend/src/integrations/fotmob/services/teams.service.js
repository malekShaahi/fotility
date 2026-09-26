import axios from "axios";
import fotmobClient from "../client.js";

const getTeamData = async (teamId) => {
  const { data } = await fotmobClient.get("/data/teams", {
    params: {
      id: teamId,
    },
  });

  return [data];
};

export default getTeamData;
