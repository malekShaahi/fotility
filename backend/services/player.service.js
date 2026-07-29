import axios from "axios";

const getPlayer = async (playerId) => {
  const { data } = await axios.get(
    `https://www.fotmob.com/api/data/playerData?id=${playerId}`,
  );

  return data;
};

export default getPlayer;
