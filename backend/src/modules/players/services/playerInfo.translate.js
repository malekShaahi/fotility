import { bingTranslateWord } from "../../../integrations/translation/bing.js";
import { abadisTranslateWord } from "../../../integrations/translation/abadis.js";
import PlayerInfo from "../models/PlayerInfo.js";
import logger from "../../../config/logger.js";

const translatedNames = [];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const processInBatches = async (items, batchSize, delay) => {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);

    await Promise.all(
      batch.map(async (item) => {
        let toPersain = await bingTranslateWord(
          item.name,
          "NR5-xQfw74zZbmEZPD6sEHJsaUNcAC7s",
          "1788011608586",
        );

        if (!toPersain) toPersain = await abadisTranslateWord(item.name);

        translatedNames.push({
          name: item.name,
          id: item.id,
          nameFa: toPersain,
        });

        logger.info(`Translated ${item.name} to ${toPersain} name`);
      }),
    );

    await PlayerInfo.bulkWrite(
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
    logger.info(`Saved on db`);

    await sleep(delay);
  }
};

export const tranaltePlayerInfo = async () => {
  try {
    const players = await PlayerInfo.find({
      $or: [{ nameFa: { $exists: false } }, { nameFa: "" }, { nameFa: null }],
    })
      .select("name id -_id")
      .lean();

    logger.warn(`Found team not translated: ${players.length}`);

    if (!players.length) return;

    await processInBatches(players, 30, 3000);

    logger.info("Done.");
  } catch (error) {
    logger.error(error, "error to tranalte playerInfo");
    throw new Error("Error to translate playerInfo");
  }
};
