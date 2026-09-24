import axios from "axios";
import fotmobClient from "../client.js";

const getLeagues = async () => {
  const { data } = await fotmobClient.get("/data/allLeagues", {
    params: {
      locale: "en",
      country: "IRN",
    },
  });

  return data.popular;
};

export default getLeagues;
