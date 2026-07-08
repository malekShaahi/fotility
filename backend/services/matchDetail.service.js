import axios from "axios";

const getMatchDetail = async (matchId) => {
  const response = await axios.get(
    `https://www.fotmob.com/api/data/matchDetails?matchId=${matchId}`,
  );

  return [response.data];
};

export default getMatchDetail;
