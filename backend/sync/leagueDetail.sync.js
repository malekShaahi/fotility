import dotenv from "dotenv";
import { performance } from "node:perf_hooks";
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
import MatchDataEnricher from "../utils/MatchDataEnricher.js";

// dotenv.config();

const updateLeagueDetail = async (leagueId) => {
  try {
    console.log("================================");
    let start = performance.now();
    const apiData = await getLeagueDetail(leagueId);
    console.log(`api data: ${(performance.now() - start).toFixed(2)}ms`);

    console.log(
      "Json size:",
      (JSON.stringify(apiData).length / 1024 / 1024).toFixed(2),
      "MB",
    );

    start = performance.now();
    const detail = extractDetail(apiData, leagueId);
    await LeagueDetail.findOneAndUpdate({ leagueId }, detail, {
      upsert: true,
      returnDocument: "after",
    });
    console.log(`detail: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const table = extractTable(apiData, leagueId);
    if (table) {
      await Table.findOneAndUpdate({ leagueId }, table, {
        upsert: true,
        returnDocument: "after",
      });
    }
    console.log(`table: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();
    const matches = extractMatches(apiData, leagueId);
    console.log(`extractMatches: ${(performance.now() - start).toFixed(2)}ms`);

    if (matches.length) {
      start = performance.now();

      const bulkOps = matches.map((match) => ({
        updateOne: {
          filter: { leagueId: match.leagueId, matchId: match.matchId }, // ترکیبی
          update: { $set: match },
          upsert: true,
        },
      }));
      console.log(`bulkOps: ${(performance.now() - start).toFixed(2)}ms`);

      try {
        start = performance.now();
        await Match.bulkWrite(bulkOps, { ordered: false });
        console.log(
          `write data on db: ${(performance.now() - start).toFixed(2)}ms`,
        );
      } catch (err) {
        console.error(
          `Some matches failed for league ${leagueId}:`,
          err.writeErrors?.length ?? err.message,
        );
      }
    }
    const io = getIO();
    start = performance.now();
    const liveMatches = await Match.find({
      started: true,
      finished: false,
      cancelled: false,
    }).lean();
    console.log(
      `find live matches: ${(performance.now() - start).toFixed(2)}ms`,
    );

    const enricher = new MatchDataEnricher();
    const matchesEnricher = await enricher.attachTeams(liveMatches);

    start = performance.now();
    io.to("home-live").emit("live-match-update", matchesEnricher);
    console.log(`Get Teams: ${(performance.now() - start).toFixed(2)}ms`);

    start = performance.now();

    const playoff = extractPlayoff(apiData, leagueId);
    if (playoff) {
      await Playoff.findOneAndUpdate({ leagueId }, playoff, {
        upsert: true,
        returnDocument: "after",
      });
    }

    console.log(`playoffs: ${(performance.now() - start).toFixed(2)}ms`);

    console.log(`League ${leagueId} (${apiData.details?.name}) updated`);

    console.log("================================");
  } catch (error) {
    console.log(`update league ditail error: ${error.message}`);
  }
};

const updateAllLeaguesDetails = async () => {
  if (!acquire("all-league-detail-sync")) return;
  try {
    const leagues = await League.find().lean();

    for (const league of leagues) {
      try {
        await updateLeagueDetail(league.id);
      } catch (err) {
        console.error(`Failed to update league ${league.id}:`, err.message);
      }
    }
    console.log("Done.");
  } catch (error) {
    console.log(`error all league detail update: ${error.message}`);
  } finally {
    release("all-league-detail-sync");
  }
};

export { updateLeagueDetail, updateAllLeaguesDetails };
