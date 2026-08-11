import axios from "axios";

const api = axios.create({
  baseURL: "https://www.fotmob.com/api",
  timeout: 40000,
  headers: {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate, br",
  },
  withCredentials: false,
  responseType: "json",
});

const getLeagueDetail = async (leagueId) => {
  const { data } = await api.get("/data/leagues", {
    params: {
      id: leagueId,
    },
  });

  return data;
};

export default getLeagueDetail;
