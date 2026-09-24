import axios from "axios";
import fotmobClient from "../client.js";

const getPlayer = async (playerId) => {
  const { data } = await fotmobClient.get("/data/playerData", {
    params: {
      id: playerId,
    },
  });

  return data;
};

export default getPlayer;
