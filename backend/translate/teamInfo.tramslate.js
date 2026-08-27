import { translateWord } from "../services/translate.service.js";
import TeamInfo from "../models/TeamInfo.js";
import dotenv from "dotenv";
import dataBase from "../database/db.js";

dotenv.config();
export const translateTeamInfo = async () => {
  try {
    await dataBase();
    const teams = await TeamInfo.find({
      $or: [{ nameFa: { $exists: false } }, { nameFa: null }, { nameFa: "" }],
    })
      .select("name id -_id")
      .lean();

    if (!teams.length) throw new Error("Error to find fields not translated");

    console.log(`Found team not translated: ${teams.length}`);

    const translatedNames = [];
    for (const team of teams) {
      const toPersain = await translateWord(team.name);

      translatedNames.push({ name: team.name, id: team.id, nameFa: toPersain });
      console.log(`Translated ${team.name} to ${toPersain} name`);
    }

    const write = await TeamInfo.bulkWrite(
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
    console.log("Done.");
  } catch (error) {}
};
translateTeamInfo();
