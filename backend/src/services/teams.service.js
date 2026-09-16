import axios from "axios";

const getTeamData = async (teamId) => {
  const { data } = await axios.get(
    `https://www.fotmob.com/api/data/teams?id=${teamId}`,
  );

  return data;
};

export default getTeamData;
