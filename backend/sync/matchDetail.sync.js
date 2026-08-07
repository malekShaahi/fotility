import dotenv from "dotenv";
import dataBase from "../database/db.js";
import Match from "../models/Match.js";
import MatchDitail from "../models/MatchDetail.js";
import getMatchDetail from "../services/matchDetail.service.js";
import { getIO } from "../websocket/index.js";
import { extractMatchDetail } from "../mappers/matchMappers.js";
import { acquire, release } from "../utils/lockManager.js";
import { hashData } from "../utils/chackUpdated.js";
import { log } from "console";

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

    for (const d of detail) {
      await MatchDitail.findOneAndUpdate(
        { "general.matchId": mId },
        { $set: d, apiHash: newHash },
        { upsert: true },
      );
    }

    // send on websocket
    const data = await MatchDitail.findOne({ matchId: mId });

    // console.log(`match id: ${mId}, data: ${data}`);
    const io = getIO();
    // log for check ws connection
    // console.log("ROOMS:", io.sockets.adapter.rooms);
    // console.log("EMIT TO:", `match:${mId}`);
    io.to(`match:${mId}`).emit("match-update", data);
    // log the updated match
    console.log(`Match ${mId} details updated`);
  } catch (error) {
    console.log(`Update match detail error: ${error.message}`);
  }
};

const updateAllMatchDitail = async () => {
  if (!acquire("all-match-detail-sync")) return;

  try {
    // await dataBase();
    const matches = await Match.find(
      {
        cancelled: false,
        $or: [
          { finished: false },
          {
            finished: true,
            utcTime: {
              $gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
            },
          },
        ],
      },
      { matchId: 1, _id: 0 },
    );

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

const updateMatches20D = async () => {
  if (!acquire("all-match-detail-sync")) return;

  try {
    const now = new Date();
    const next20Days = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const matches = await Match.find(
      {
        cancelled: false,
        utcTime: {
          $gte: last24Hours,
          $lte: next20Days,
        },
      },
      { matchId: 1, _id: 0 },
    );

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

export { updateAllMatchDitail, updateMatchDitail, updateMatches20D };
