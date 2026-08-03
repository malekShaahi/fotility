import axios from "axios";

const getTeamData = (teamId) => {
  const { data } = axios.get(`https://www.fotmob.com/api/data/teams?id=${teamId}`)


  return data;
}

export default getTeamData
