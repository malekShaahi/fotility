import dotenv from "dotenv";
import getLeagueDetail from "../services/leagueDetail.service.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../models/Table.js";
import Match from "../models/Match.js";
import Playoff from "../models/Playoff.js";
import League from "../models/League.js";
import dataBase from "../database/db.js";
import { acquire, release } from "../utils/lockManager.js";
import {
  extractDetail,
  extractTable,
  extractMatches,
  extractPlayoff,
} from "../mappers/leagueMappers.js";
import { getIO } from "../websocket/index.js";

// dotenv.config();

const updateLeagueDetail = async (leagueId) => {
  try {
    const apiData = await getLeagueDetail(leagueId);
    const season = apiData.details?.selectedSeason;

    const detail = extractDetail(apiData, leagueId, season);
    await LeagueDetail.findOneAndUpdate({ leagueId, season }, detail, {
      upsert: true,
      returnDocument: "after",
    });

    const table = extractTable(apiData, leagueId, season);
    if (table) {
      await Table.findOneAndUpdate({ leagueId, season }, table, {
        upsert: true,
        returnDocument: "after",
      });
    }

    const matches = extractMatches(apiData, leagueId, season);
    if (matches.length) {
      const bulkOps = matches.map((match) => ({
        updateOne: {
          filter: { leagueId: match.leagueId, matchId: match.matchId }, // ترکیبی
          update: { $set: match },
          upsert: true,
        },
      }));

      try {
        await Match.bulkWrite(bulkOps, { ordered: false });
      } catch (err) {
        console.error(
          `Some matches failed for league ${leagueId}:`,
          err.writeErrors?.length ?? err.message,
        );
      }
    }
    const io = getIO();
    const liveMatches = await Match.find({
      started: true,
      finished: false,
      cancelled: false,
    });
    io.to("home-live").emit("live-match-update", liveMatches);

    const playoff = extractPlayoff(apiData, leagueId, season);
    if (playoff) {
      await Playoff.findOneAndUpdate({ leagueId, season }, playoff, {
        upsert: true,
        returnDocument: "after",
      });
    }

    console.log(`League ${leagueId} (${apiData.details?.name}) updated`);
  } catch (error) {
    console.log(`update league ditail error: ${error.message}`);
  }
};

const updateAllLeaguesDetails = async () => {
  if (!acquire("all-league-detail-sync")) return;
  try {
    // await dataBase();
    const leagues = await League.find();

    for (const league of leagues) {
      try {
        await updateLeagueDetail(league.id);
      } catch (err) {
        console.error(`Failed to update league ${league.id}:`, err.message);
      }
    }
    console.log("Done.");
  } catch (error) {
    console.log(`error all league ditail update: ${error.message}`);
  } finally {
    release("all-league-detail-sync");
  }
};

export { updateLeagueDetail, updateAllLeaguesDetails };
