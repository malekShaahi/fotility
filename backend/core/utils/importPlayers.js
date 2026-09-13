import dotenv from "dotenv";
import MatchDetail from "../models/MatchDetail.js";
import Player from "../models/Player.js";
import getPlayer from "../services/player.service.js";
import dataBase from "../database/db.js";
import PlayerInfo from "../models/PlayerInfo.js";
import { playerInfoMapper } from "../mappers/playerInfoMappers.js";
import logger from "../config/logger.js";

// dotenv.config();

const importPlayers = async () => {
  // await dataBase();

  const matches = await MatchDetail.find({}, { content: 1, _id: 0 });

  const playerIds = new Set();

  for (const match of matches) {
    const lineup = match.content?.lineup;

    if (!lineup) continue;

    const teams = [lineup.homeTeam, lineup.awayTeam];

    for (const team of teams) {
      if (!team) continue;

      const groups = [team.starters, team.subs, team.bench];

      for (const group of groups) {
        if (!Array.isArray(group)) continue;

        for (const player of group) {
          if (player?.id) {
            playerIds.add(player.id);
          }
        }
      }
    }
  }

  logger.info(`Found ${playerIds.size} unique players`);

  for (const playerId of playerIds) {
    try {
      logger.info(`Importing ${playerId}`);

      const player = await getPlayer(playerId);

      await Player.findOneAndUpdate(
        { id: playerId }, // یا playerId اگر اسم فیلدت اینه
        {
          ...player,
          playerIcon: `https://images.fotmob.com/image_resources/playerimages/${playerId}.png`,
        },
        {
          upsert: true,
          returnDocument: "after",
          setDefaultsOnInsert: true,
        },
      );

      logger.info(`✔ Imported ${playerId}`);
    } catch (err) {
      logger.error(err, `❌ Error importing ${playerId}`);
    }
  }

  logger.info("Done");
};

export const syncPlayerImages = async () => {
  try {
    const players = await Player.find({}, { id: 1, _id: 1 });

    if (!players.length) {
      console.log("No players found.");
      return;
    }

    const operations = players.map((player) => ({
      updateOne: {
        filter: { _id: player._id },
        update: {
          $set: {
            playerIcon: `https://images.fotmob.com/image_resources/playerimages/${player.id}.png`,
          },
        },
      },
    }));

    await Player.bulkWrite(operations);

    logger.info(`✅ Synced ${players.length} player images.`);
  } catch (error) {
    logger.error(error, "Sync player images error:");
  }
};

export const importPlayerInfo = async () => {
  const players = await Player.find({}, { id: 1, _id: 0 }).lean();

  for (const { id } of players) {
    try {
      logger.info(`Importing ${id}...`);

      const player = await getPlayer(id);

      await PlayerInfo.findOneAndUpdate({ id }, playerInfoMapper(player), {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      });

      logger.info(`✅ Imported ${id}`);
    } catch (err) {
      logger.error(err, `❌ Error importing ${id}:`);
    }
  }

  logger.info("Done");
};

// importPlayerInfo();
