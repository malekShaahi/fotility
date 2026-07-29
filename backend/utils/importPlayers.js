import dotenv from "dotenv";
import MatchDetail from "../models/MatchDetail.js";
import Player from "../models/Player.js";
import getPlayer from "../services/player.service.js";
import dataBase from "../database/db.js";

dotenv.config();

const importPlayers = async () => {
  await dataBase();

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
          playerIcon: `https://www.fotmob.com/api/data/playerData?id=${playerId}`,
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

importPlayers();
