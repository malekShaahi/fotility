import dotenv from "dotenv";
import { performance } from "node:perf_hooks";
import dataBase from "../database/db.js";
import Match from "../models/Match.js";
import MatchDitail from "../models/MatchDetail.js";
import getMatchDetail from "../services/matchDetail.service.js";
import { getIO } from "../websocket/index.js";
import { extractMatchDetail } from "../mappers/matchMappers.js";
import { acquire, release } from "../utils/lockManager.js";
import { hashData } from "../utils/chackUpdated.js";
import { getTeamData, getTeamDataObject } from "../utils/teamMap.js";
import { getPlayers } from "../utils/playerMap.js";

const updateMatchDitail = async (mId) => {
  try {
    let start = performance.now();
    console.log(`========================================`);
    const getMatchs = await getMatchDetail(mId);
    console.log(`GetMatchData: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const detail = extractMatchDetail(getMatchs);
    console.log(`Detail: ${(performance.now() - start).toFixed(2)}ms`);

    // GET HASH DATA
    start = performance.now();
    const newHash = await hashData(detail);
    console.log(`Hash: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const old = await MatchDitail.findOne({ matchId: mId })
      .select("apiHash")
      .lean();
    console.log(`old Hash: ${(performance.now() - start).toFixed(2)}ms`);

    if (old?.apiHash === newHash) {
      console.log(`Match ${mId} unchanged`);
      return null;
    }

    start = performance.now();
    // const operations = detail.map((match) => ({
    //   updateOne: {
    //     filter: {
    //       matchId: mId,
    //     },
    //     update: {
    //       $set: {
    //         match,
    //       },
    //     },
    //     upsert: true,
    //   },
    // }));

    // await MatchDitail.bulkWrite(operations);

    for (const d of detail) {
      await MatchDitail.findOneAndUpdate(
        { "general.matchId": mId },
        { $set: d, apiHash: newHash },
        { upsert: true },
      );
    }
    console.log(
      `update match details: ${(performance.now() - start).toFixed(2)}ms`,
    );

    // send on websocket
    start = performance.now();
    const data = await MatchDitail.findOne({ matchId: mId }).lean();
    console.log(`read data: ${(performance.now() - start).toFixed(2)}ms`);
    console.log(`========================================`);

    // console.log(`match id: ${mId}, data: ${data}`);
    const io = getIO();
    // log for check ws connection
    // console.log("ROOMS:", io.sockets.adapter.rooms);
    // console.log("EMIT TO:", `match:${mId}`);

    const matchesWithTeams = await getTeamDataObject(data);
    const matchPlayers = await getPlayers(matchesWithTeams);

    io.to(`match:${mId}`).emit("match-update", matchesWithTeams);
    // log the updated match
    console.log(`Match ${mId} details updated`);
    return data;
  } catch (error) {
    console.log(`Update match detail error: ${error.message}`);
  }
};

const updateAllMatchDitail = async () => {
  if (!acquire("all-match-detail-sync")) return;

  try {
    let start = performance.now();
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
    ).lean();
    console.log(`find matches on: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    for (const m of matches) {
      await updateMatchDitail(m.matchId);
    }
    console.log(`update time: ${(performance.now() - start).toFixed(2)}ms`);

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
    let start = performance.now();

    const matches = await Match.find(
      {
        cancelled: false,
        utcTime: {
          $gte: last24Hours,
          $lte: next20Days,
        },
      },
      { matchId: 1, _id: 0 },
    ).lean();

    console.log(`read data: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();

    for (const m of matches) {
      await updateMatchDitail(m.matchId);
    }
    console.log(`update time: ${(performance.now() - start).toFixed(2)}ms`);

    console.log("Done.");
  } catch (error) {
    console.error(`Failed to update match `, error.message);
  } finally {
    release("all-match-detail-sync");
  }
};

export { updateAllMatchDitail, updateMatchDitail, updateMatches20D };
