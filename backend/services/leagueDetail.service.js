import axios from "axios";

const getLeagueDetail = async (leagueId) => {
  const response = await axios.get(
    `https://www.fotmob.com/api/data/leagues?id=${leagueId}`,
  );

  return response.data;
};

export default getLeagueDetail;
