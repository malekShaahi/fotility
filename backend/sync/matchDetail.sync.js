import dotenv from "dotenv";
import dataBase from "../database/db.js";
import Match from "../models/Match.js";
import MatchDitail from "../models/MatchDetail.js";
import getMatchDetail from "../services/matchDetail.service.js";
import { extractMatchDetail } from "../mappers/matchMappers.js";
import { acquire, release } from "../utils/lockManager.js";
import { hashData } from "../utils/chackUpdated.js";

// dotenv.config();

const updateMatchDitail = async (mId) => {
  try {
    // await dataBase();
    const getMatchs = await getMatchDetail(mId);
    const detail = extractMatchDetail(getMatchs);
    // GET HASH DATA
    const newHash = await hashData(detail);
    const old = await MatchDitail.findOne({ matchId: mId }).select("apiHash");

    if (old?.apiHash === newHash) {
      console.log(`Match ${mId} unchanged`);
      return;
    }

    await MatchDitail.findOneAndUpdate(
      { "general.matchId": mId },
      { $set: { ...detail, apiHash: newHash } },
      { upsert: true },
    );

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
