import axios from "axios";
import fotmobClient from "../client.js";

const seatchAll = async (value) => {
  const { data } = await fotmobClient.get("/data/search/suggest", {
    params: {
      hits: 50,
      lang: "en",
      term: value,
    },
  });
  return data;
};

export default seatchAll;
