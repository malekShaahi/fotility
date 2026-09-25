import { performance } from "node:perf_hooks";
import plimit from "p-limit";
import Match from "../models/Match.js";
import MatchDitail from "../models/MatchDetail.js";
import getMatchDetail from "../../../integrations/fotmob/services/matchDetail.service.js";
import { getIO } from "../../../websocket/index.js";
import { extractMatchDetail } from "../mappers/matchMappers.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import { hashData } from "../../../core/utils/chackUpdated.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import logger from "../../../config/logger.js";

const limit = plimit(30);

const processMatches = async (cursor) => {
  const tasks = [];

  for await (const match of cursor) {
    tasks.push(limit(() => updateMatchDitail(match.matchId)));
  }

  await Promise.all(tasks);
};

const updateMatchDitail = async (mId) => {
  try {
    let start = performance.now();
    console.log(`========================================`);
    const getMatchs = await getMatchDetail(mId);
    logger.info(`GetMatchData: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const detail = extractMatchDetail(getMatchs);
    logger.info(`Detail: ${(performance.now() - start).toFixed(2)}ms`);

    // GET HASH DATA
    start = performance.now();
    const newHash = await hashData(detail);
    logger.info(`Hash: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const old = await MatchDitail.findOne({ matchId: mId })
      .select("apiHash")
      .lean();
    logger.info(`old Hash: ${(performance.now() - start).toFixed(2)}ms`);

    if (old?.apiHash === newHash) {
      logger.info(`Match ${mId} unchanged`);
      return null;
    }

    start = performance.now();
    const operations = detail.map((match) => ({
      updateOne: {
        filter: {
          "general.matchId": mId,
        },
        update: {
          $set: {
            ...match,
            apiHash: newHash,
          },
        },
        upsert: true,
      },
    }));

    await MatchDitail.bulkWrite(operations);

    logger.info(
      `update match details: ${(performance.now() - start).toFixed(2)}ms`,
    );

    // send on websocket
    start = performance.now();
    const data = await MatchDitail.findOne({ matchId: mId }).lean();
    logger.info(`read data: ${(performance.now() - start).toFixed(2)}ms`);
    console.log(`========================================`);

    // console.log(`match id: ${mId}, data: ${data}`);
    const io = getIO();
    // log for check ws connection
    // console.log("ROOMS:", io.sockets.adapter.rooms);
    // console.log("EMIT TO:", `match:${mId}`);

    const enricher = new MatchDataEnricher();
    const matches = await enricher.attachTeamsToMatch(data);
    const players = await enricher.attachPlayersToTeam(matches);

    io.to(`match:${mId}`).emit("match-update", players);
    // log the updated match
    logger.info(`Match ${mId} details updated`);
    return data;
  } catch (error) {
    logger.error(error, `Update match detail error`);
  }
};

const updateAllMatchDitail = async () => {
  if (!acquire("all-match-detail-sync")) return;

  try {
    let start = performance.now();

    const cursor = Match.find(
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
    )
      .lean()
      .cursor();

    logger.info(`find matches on: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();

    await processMatches(cursor);

    logger.info(`Update time: ${(performance.now() - start).toFixed(2)}ms`);

    logger.info("Done.");
  } catch (error) {
    logger.error(error, `Failed to update match`);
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

    const cursor = await Match.find(
      {
        cancelled: false,
        utcTime: {
          $gte: last24Hours,
          $lte: next20Days,
        },
      },
      { matchId: 1, _id: 0 },
    )
      .lean()
      .cursor();

    logger.info(`read data: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();

    await processMatches(cursor);

    logger.info(`update time: ${(performance.now() - start).toFixed(2)}ms`);

    logger.info("Done.");
  } catch (error) {
    logger.error(error, `Failed to update match`);
  } finally {
    release("all-match-detail-sync");
  }
};
updateAllMatchDitail();
export { updateAllMatchDitail, updateMatchDitail, updateMatches20D };
