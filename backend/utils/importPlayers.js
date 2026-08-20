import dotenv from "dotenv";
import MatchDetail from "../models/MatchDetail.js";
import Player from "../models/Player.js";
import getPlayer from "../services/player.service.js";
import dataBase from "../database/db.js";
import PlayerInfo from "../models/PlayerInfo.js";
import { playerInfoMapper } from "../mappers/playerInfoMappers.js";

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

  console.log(`Found ${playerIds.size} unique players`);

  for (const playerId of playerIds) {
    try {
      console.log(`Importing ${playerId}`);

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

      console.log(`✔ Imported ${playerId}`);
    } catch (err) {
      console.error(`❌ Error importing ${playerId}`, err.message);
    }
  }

  console.log("Done");
};

export const syncPlayerImages = async () => {
  await dataBase();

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

    console.log(`✅ Synced ${players.length} player images.`);
  } catch (error) {
    console.error("Sync player images error:", error.message);
  }
};

export const importPlayerInfo = async () => {
  await dataBase();

  const players = await Player.find({}, { id: 1, _id: 0 }).lean();

  for (const { id } of players) {
    try {
      console.log(`Importing ${id}...`);

      const player = await getPlayer(id);

      await PlayerInfo.findOneAndUpdate({ id }, playerInfoMapper(player), {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      });

      console.log(`✅ Imported ${id}`);
    } catch (err) {
      console.error(`❌ Error importing ${id}:`, err.message);
    }
  }

  console.log("Done");
};

// importPlayerInfo();
