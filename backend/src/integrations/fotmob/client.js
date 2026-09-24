import axios from "axios";

const fotmobClient = axios.create({
  baseURL: "https://www.fotmob.com/api",
  timeout: 50000,
  headers: {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate, br",
  },
  withCredentials: false,
  responseType: "json",
});

export default fotmobClient;
