import pLimit from "p-limit";
import { performance } from "node:perf_hooks";
import Player from "../models/Player.js";
import { hashData } from "../../../core/utils/chackUpdated.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import logger from "../../../config/logger.js";
import getPlayer from "../../../integrations/fotmob/services/player.service.js";
import dotenv from "dotenv";
import dataBase from "../../../config/db.js";

dotenv.config({});

const CONCURRENCY = 20;
const limit = pLimit(CONCURRENCY);

const processPlayer = async (players) => {
  const tasks = players.map((player) =>
    limit(async () => {
      try {
        await updatePlayerDetails(player.id, player.etagFotmob);
      } catch (error) {
        logger.error(`Failed to update player ${player.id}: ${error.message}`);
      }
    }),
  );

  await Promise.all(tasks);
};

const updatePlayerDetails = async (playerId, oldEtag) => {
  // log start time
  let start = performance.now();
  // get player data from fotmob api
  const { data, etag, notModified } = await getPlayer(playerId, oldEtag);

  logger.info(`Get player data: ${(performance.now() - start).toFixed(2)}ms`);

  if (notModified) return;

  // if data have update save data to dataBase
  start = performance.now();
  const operations = data.map((player) => ({
    updateOne: {
      filter: {
        id: playerId,
      },
      update: {
        $set: {
          ...player,
          etagFotmob: etag,
        },
      },
      upsert: true,
    },
  }));

  await Player.bulkWrite(operations);
  // log the time for update
  logger.info(
    `update player details: ${(performance.now() - start).toFixed(2)}ms`,
  );
};

const updateAllPlayerDetails = async () => {
  await dataBase();
  if (!acquire("all-player-detail-sync")) return;
  try {
    let start = performance.now();
    const players = await Player.find().select("id etagFotmob -_id").lean();

    logger.info(`find player on: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    await processPlayer(players);
    logger.info(`Update time: ${(performance.now() - start).toFixed(2)}ms`);

    logger.info("Done.");
  } catch (error) {
    logger.error(`Erorr to update player details ${error.message}`);
    logger.error(error.response?.status);
    logger.error(error.response?.data);
    logger.error(error.response?.headers);
  } finally {
    release("all-player-detail-sync");
  }
};

updateAllPlayerDetails();

export { updateAllPlayerDetails, updatePlayerDetails };
