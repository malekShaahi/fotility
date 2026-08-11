import axios from "axios";

const api = axios.create({
  baseURL: "https://www.fotmob.com/api",
  timeout: 50000,
  headers: {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate, br",
  },
  withCredentials: false,
  responseType: "json",
});

const getMatchDetail = async (matchId) => {
  const { data } = await api.get(`/data/matchDetails`, {
    params: {
      matchId,
    },
  });
  return [data];
};

export default getMatchDetail;
