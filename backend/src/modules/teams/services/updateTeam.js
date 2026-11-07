import pLimit from "p-limit";
import Team from "../models/Team.js";
import getTeamData from "../../../integrations/fotmob/services/teams.service.js";
import logger from "../../../config/logger.js";
import { redisClient } from "../../../redis/cleint.js";

const limit = pLimit(4);

export const updateTeamsOnEndMatch = async (teams) => {
  logger.info("Started updating teams");

  const teamIds = [...new Set(teams)];

  const results = await Promise.allSettled(
    teamIds.map((teamId) => limit(() => getTeamData(teamId))),
  );

  const teamsData = results
    .filter(
      (r) => r.status === "fulfilled" && r.value?.[0]?.details?.id != null,
    )
    .map((r) => r.value[0]);

  const operations = teamsData.map((team) => ({
    updateOne: {
      filter: {
        "details.id": team.details.id,
      },
      update: {
        $set: team,
      },
      upsert: true,
    },
  }));

  if (operations.length === 0) {
    logger.warn("No valid team data to update");
    return;
  }

  const failedResults = results.filter((r) => r.status === "rejected");

  if (failedResults.length > 0) {
    logger.warn(
      { failedCount: failedResults.length },
      "Some team requests failed",
    );
  }

  const result = await Team.bulkWrite(operations);

  try {
    await redisClient.del(
      ...teamsData.map((team) => `redis:team:${team.details.id}`),
    );
  } catch (error) {
    logger.warn({ error: error.message }, "Failed to invalidate team cache");
  }

  logger.info(
    {
      requested: teamIds.length,
      received: teamsData.length,
      failed: failedResults.length,
      modified: result.modifiedCount,
      upserted: result.upsertedCount,
    },
    "Finished updating teams",
  );
};
