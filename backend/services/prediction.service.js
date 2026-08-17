import Prediction from "../models/Prediction.js";
import Match from "../models/Match.js";
import { addXp } from "./xp.service.js";
import dataBase from "../database/db.js";
import dotenv from "dotenv";

const chcekWiner = (homeScore, awayScore) => {
  if (homeScore > awayScore) return "home";
  else if (awayScore > homeScore) return "away";
  else return "draw";
};

export const evaluateMatchPredictions = async (matchId) => {
  await dataBase();
  // 1 => See who won.
  const match = await Match.findOne({ matchId });
  if (!match) throw new Error("not found this match");

  // get the score str from db
  const scoreStr = match?.scoreStr?.trim();
  const formatScoreStr = scoreStr?.split("-") || [null, null];

  // convert score str to number
  const homeScoreData = Number(formatScoreStr[0]);
  const awayScoreData = Number(formatScoreStr[1]);
  // check who win
  // whoWin return true home team is win if return false away team is win
  const result = chcekWiner(homeScoreData, awayScoreData);
  // 2 => Evaluating games
  const prediction = await Prediction.find({
    matchId,
    evaluated: false,
  }).lean();
  // 3 => add xp for currect prediction
  for (const p of prediction) {
    const isExact =
      p.homeScore === homeScoreData && p.awayScore === awayScoreData;

    const userResult = chcekWiner(p.homeScore, p.awayScore);

    const isWinnerCurrect = userResult === result;

    if (isExact) {
      await addXp(p.userId, 50);
    } else if (isWinnerCurrect) {
      await addXp(p.userId, 20);
    }
  }

  return await Prediction.updateMany(
    { matchId, evaluated: false },
    { $set: { evaluated: true } },
  );
};
