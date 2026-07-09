import Match from "../models/Match.js";
import MatchDetail from "../models/MatchDetail.js";

// dotenv.config();

const updateLogo = async () => {
  try {
    const matches = await MatchDetail.find(
      {},
      { matchId: 1, "header.teams": 1, _id: 0 },
    );

    matches.map(
      async (m) =>
        await Match.findOneAndUpdate(
          { matchId: m.matchId },
          { teams: m.header.teams },
        ),
    );
    console.log(`All logos updated`);
  } catch (error) {
    console.log(`Error in update logo: ${error.message}`);
  }
};
export default updateLogo;
