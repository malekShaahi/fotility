import axios from "axios";

const seatchAll = async (value) => {
  const { data } = await axios.get(
    `https://www.fotmob.com/api/data/search/suggest?hits=50&lang=en&term=${value}`,
  );

  return data;
};

export default seatchAll;
