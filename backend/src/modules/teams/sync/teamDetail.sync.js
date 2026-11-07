import pLimit from "p-limit";
import { performance } from "node:perf_hooks";
import Team from "../models/Team.js";
import { hashData } from "../../../core/utils/chackUpdated.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import logger from "../../../config/logger.js";
import getTeam from "../../../integrations/fotmob/services/teams.service.js";
import { redisClient } from "../../../redis/cleint.js";

const limit = pLimit(20);

const processTeam = async (cursor) => {
  const tasks = [];

  for await (const team of cursor) {
    tasks.push(limit(() => updateTeamDetails(team.details.id)));
  }

  await Promise.all(tasks);
};

const updateTeamDetails = async (teamId) => {
  // log start time
  let start = performance.now();
  // get team data from fotmob api
  const teamData = await getTeam(teamId);
  logger.info(`Get team data: ${(performance.now() - start).toFixed(2)}ms`);
  // create hash
  start = performance.now();
  const createHash = await hashData(teamData);
  logger.info(`Create hash: ${(performance.now() - start).toFixed(2)}ms`);

  // get old hash
  start = performance.now();
  const oldHash = await Team.findOne({ "details.id": teamId })
    .select("hash")
    .lean();
  logger.info(`Get old hash: ${(performance.now() - start).toFixed(2)}ms`);

  // check old hash with new
  if (oldHash?.hash === createHash) {
    logger.info(`Team ${teamId} unchanged`);
    return null;
  }
  // if data have update save data to dataBase
  start = performance.now();
  const operations = teamData.map((team) => ({
    updateOne: {
      filter: {
        "details.id": teamId,
      },
      update: {
        $set: {
          ...team,
          hash: createHash,
        },
      },
      upsert: true,
    },
  }));

  await Team.bulkWrite(operations);

  const redisTeamKey = `redis:team:${teamId}`;
  await redisClient.del(redisTeamKey);
  // log the time for update
  logger.info(
    `update team details: ${(performance.now() - start).toFixed(2)}ms`,
  );
};

const updateAllTeamDetails = async () => {
  if (!acquire("all-team-detail-sync")) return;
  try {
    let start = performance.now();
    const cursor = await Team.find().select("details.id -_id").lean().cursor();
    logger.info(`find teams on: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    await processTeam(cursor);
    logger.info(`Update time: ${(performance.now() - start).toFixed(2)}ms`);

    logger.info("Done.");
  } catch (error) {
    logger.error(`Erorr to update team details ${error.message}`);
  } finally {
    release("all-team-detail-sync");
  }
};

export { updateTeamDetails, updateAllTeamDetails };
