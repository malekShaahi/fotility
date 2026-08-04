import dotenv from "dotenv";
import TeamInfo from "../models/TeamInfo.js";
import Team from "../models/Team.js";
import Match from "../models/Match.js";
import getTeamData from "../services/teams.service.js";
import { teamInfoMapper } from "../mappers/teamMappers.js";
import dataBase from "../database/db.js";

dotenv.config({});

const syncTeamsInfo = async () => {
  await dataBase();
  const getTeamId = await Match.find({}, { homeTeam: 1, awayTeam: 1, _id: 0 });
  const teamIds = new Set();

  for (const teams of getTeamId) {
    const teamsId = [teams.homeTeam.id, teams.awayTeam.id];

    for (const id of teamsId) {
      teamIds.add(id);
    }
  }

  console.log(`Found ${teamIds.size} unique Team`);

  for (const teamId of teamIds) {
    try {
      const getTeamFromFotmob = await getTeamData(teamId);
      const mapedData = teamInfoMapper(getTeamFromFotmob);

      await TeamInfo.findOneAndUpdate(
        { id: teamId },
        { ...mapedData },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      console.log(`✔ Imported ${teamId}`);
    } catch (error) {
      console.log(`Impoert Team Erro: ${error.message}`);
    }
  }
  console.log("Done");
};

const syncTeams = async () => {
  await dataBase();
  const getTeamId = await Match.find({}, { homeTeam: 1, awayTeam: 1, _id: 0 });
  const teamIds = new Set();

  for (const teams of getTeamId) {
    const teamsId = [teams.homeTeam.id, teams.awayTeam.id];

    for (const id of teamsId) {
      teamIds.add(id);
    }
  }

  console.log(`Found ${teamIds.size} unique Team`);

  for (const teamId of teamIds) {
    try {
      const getTeamFromFotmob = await getTeamData(teamId);

      await Team.findOneAndUpdate(
        { "details.id": teamId },
        { ...getTeamFromFotmob },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      console.log(`✔ Imported ${teamId}`);
    } catch (error) {
      console.log(`Impoert Team Erro: ${error.message}`);
    }
  }
  console.log("Done");
};
