import dotenv from "dotenv";
import dataBase from "../database/db.js";
import Match from "../models/Match.js";
import MatchDitail from "../models/MatchDetail.js";
import getMatchDetail from "../services/matchDetail.service.js";
import { extractMatchDetail } from "../mappers/matchMappers.js";
import { acquire, release } from "../utils/lockManager.js";

// dotenv.config();

const updateMatchDitail = async (mId) => {
  try {
    // await dataBase();
    const getMatchs = await getMatchDetail(mId);
    const detail = extractMatchDetail(getMatchs);

    for (const d of detail) {
      await MatchDitail.findOneAndUpdate(
        { "general.matchId": mId },
        { $set: d },
        { upsert: true },
      );
    }
    console.log(`Match ${mId} details updated`);
  } catch (error) {
    console.log(`Update match dital error: ${error.message}`);
  }
};

const updateAllMatchDitail = async () => {
  if (!acquire("all-match-detail-sync")) return;

  try {
    // await dataBase();
    const matches = await Match.find({}, { matchId: 1, _id: 0 });

    for (const m of matches) {
      await updateMatchDitail(m.matchId);
    }
    console.log("Done.");
  } catch (error) {
    console.error(`Failed to update match `, error.message);
  } finally {
    release("all-match-detail-sync");
  }
};

export { updateAllMatchDitail, updateMatchDitail };
