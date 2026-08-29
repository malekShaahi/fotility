import { translateWord } from "../services/translate.service.js";
import TeamInfo from "../models/TeamInfo.js";
import dotenv from "dotenv";
import logger from "../config/logger.js";

const translatedNames = [];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const processInBatches = async (items, batchSize, delay) => {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);

    await Promise.all(
      batch.map(async (item) => {
        const toPersain = await translateWord(item.name);

        translatedNames.push({
          name: item.name,
          id: item.id,
          nameFa: toPersain,
        });

        logger.info(`Translated ${item.name} to ${toPersain} name`);
      }),
    );
  }

  await sleep(delay);
};

export const translateTeamInfo = async () => {
  try {
    await dataBase();
    const teams = await TeamInfo.find({
      $or: [{ nameFa: { $exists: false } }, { nameFa: null }, { nameFa: "" }],
    })
      .select("name id -_id")
      .lean();

    logger.warn(`Found team not translated: ${teams.length}`);

    if (!teams.length) return;

    await processInBatches(teams, 20, 200);

    await TeamInfo.bulkWrite(
      translatedNames.map((result) => ({
        updateOne: {
          filter: {
            id: result.id,
          },
          update: {
            $set: {
              nameFa: result.nameFa,
            },
          },
        },
      })),
    );
    logger.info("Done.");
  } catch (error) {
    logger.error(error, "error to tranalte teamInfo");
    throw new Error("Error to translate teamInfo");
  }
};
