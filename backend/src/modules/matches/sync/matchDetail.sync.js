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
    tasks.push(limit(() => updateMatchDitail(match.matchId, match.fotmobEtag)));
  }

  await Promise.all(tasks);
};

const updateMatchDitail = async (mId, oldEtag) => {
  try {
    let start = performance.now();
    console.log(`========================================`);
    const { data, etag, notModified } = await getMatchDetail(mId, oldEtag);
    logger.info(`GetMatchData: ${(performance.now() - start).toFixed(2)}ms`);

    if (notModified) return;

    start = performance.now();
    const detail = extractMatchDetail(data);
    logger.info(`Detail: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const operations = detail.map((match) => ({
      updateOne: {
        filter: {
          matchId: mId,
        },
        update: {
          $set: {
            ...match,
            fotmobEtag: etag,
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

    const io = getIO();
    const nsp = io.of("/matches");
    const room = `match:${mId}`;
    const roomSize = nsp.adapter.rooms.get(room)?.size ?? 0;

    if (roomSize > 0) {
      logger.info("get update from web socket");
      const webSocektData = await MatchDitail.findOne({ matchId: mId }).lean();

      logger.info(`read data: ${(performance.now() - start).toFixed(2)}ms`);
      console.log(`========================================`);

      // console.log(`match id: ${mId}, data: ${data}`);
      // log for check ws connection
      // console.log("ROOMS:", io.sockets.adapter.rooms);
      // console.log("EMIT TO:", `match:${mId}`);

      const enricher = new MatchDataEnricher();
      const matches = await enricher.attachTeamsToMatch(webSocektData);
      const players = await enricher.attachPlayersToTeam(matches);

      io.of("/matches").to(`match:${mId}`).emit("match-update", players);

      return webSocektData;
    }

    // log the updated match
    logger.info(`Match ${mId} details updated`);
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
      { matchId: 1, _id: 0, fotmobEtag: 1 },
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
      { matchId: 1, _id: 0, fotmobEtag: 1 },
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

export { updateAllMatchDitail, updateMatchDitail, updateMatches20D };
