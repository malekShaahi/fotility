import dotenv from "dotenv";
import League from "../models/League.js";
import getLeagues from "../../../integrations/fotmob/services/leagues.service.js";
import { acquire, release } from "../../../core/utils/lockManager.js";
import logger from "../../../config/logger.js";

const updateLeagues = async () => {
  if (!acquire("league-sync")) return;

  try {
    logger.info(`Start Sync Leagues`);
    const apiLeagues = await getLeagues();
    const dataBaseLeagues = await League.find().select("-__v -_id");

    const dbMap = new Map(dataBaseLeagues.map((l) => [l.id, l]));

    for (const league of apiLeagues) {
      const dbLeague = dbMap.get(league.id);

      if (!dbLeague) {
        await League.create({
          id: league.id,
          name: league.name,
          ccode: league.ccode,
        });
        logger.info("Leagues Updated");

        continue;
      }

      if (dbLeague.name !== league.name || dbLeague.ccode !== league.ccode) {
        const updateleague = await League.updateOne(
          { id: league.id },
          { $set: { name: league.name, ccode: league.ccode } },
          { upsert: true },
        );
        logger.info(`updated ${league.name}`);
      }
    }
    logger.info(`league updated successfully`);
  } catch (error) {
    logger.error(error, `League sync error`);
  } finally {
    release("league-sync");
  }
};

export { updateLeagues };
