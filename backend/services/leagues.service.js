import axios from "axios";

const getLeagues = async () => {
  const response = await axios.get(
    "https://www.fotmob.com/api/data/allLeagues?locale=en&country=IRN",
  );

  return response.data.popular;
};

export default getLeagues;
