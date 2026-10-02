import pLimit from "p-limit";
import LeagueDetail from "../models/LeagueDetail.js";
import getLeagueDetail from "../../../integrations/fotmob/services/leagueDetail.service.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import { extractDetail } from "../mappers/leagueMappers.js";
import logger from "../../../config/logger.js";

const limit = pLimit(8);

const updateLeagues = async () => {
  if (!acquire("league-sync")) return;

  try {
    logger.info("Start Sync Leagues");

    const leagues = await LeagueDetail.find().select("leagueId").lean();

    const leagueIds = [...new Set(leagues.map((league) => league.leagueId))];

    const operations = [];

    await Promise.all(
      leagueIds.map((leagueId) =>
        limit(async () => {
          try {
            const apiData = await getLeagueDetail(leagueId);

            const season = apiData.details?.latestSeason;

            const detail = extractDetail(apiData, leagueId, season);

            operations.push({
              updateOne: {
                filter: {
                  leagueId: detail.leagueId,
                  season: detail.season,
                },
                update: {
                  $set: {
                    ...detail,
                    updatedAt: new Date(),
                  },
                },
                upsert: true,
              },
            });
          } catch (error) {
            logger.error(error, `Failed to sync league ${leagueId}`);
          }
        }),
      ),
    );

    if (!operations.length) {
      logger.info("No league details to update");
      return;
    }

    const result = await LeagueDetail.bulkWrite(operations, {
      ordered: false,
    });

    logger.info(
      `League sync completed: ${result.modifiedCount} updated, ${result.upsertedCount} inserted`,
    );
  } catch (error) {
    logger.error(error, "League sync error");
  } finally {
    release("league-sync");
  }
};

export { updateLeagues };
