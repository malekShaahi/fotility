import pLimit from "p-limit";
import Match from "../models/Match.js";
import { updateLeagueDetail } from "../../leagues/sync/leagueDetail.sync.js";
import { updateMatchDitail } from "./matchDetail.sync.js";
import { evaluateMatchPredictions } from "../services/prediction.service.js";
import logger from "../../../config/logger.js";

const limit = pLimit(10);
let isRun = false;

export const updateLiveMatches = async () => {
  if (isRun) return;

  isRun = true;
  try {
    const liveMatches = await Match.find({
      started: true,
      finished: false,
      cancelled: false,
    })
      .select("matchId leagueId")
      .lean();
    if (!liveMatches.length) return;

    const leagueIds = [...new Set(liveMatches.map((match) => match.leagueId))];
    // update leagues
    const [, matchDetails] = await Promise.all([
      Promise.all(leagueIds.map((id) => limit(() => updateLeagueDetail(id)))),
      Promise.all(
        liveMatches.map((match) =>
          limit(() => updateMatchDitail(match.matchId)),
        ),
      ),
    ]);

    const finishedMatches = matchDetails.filter(
      (match) => match?.general?.finished,
    );

    await Promise.all(
      finishedMatches.map((match) => evaluateMatchPredictions(match.matchId)),
    );
  } catch (error) {
    logger.error(error, "Error in live update");
  } finally {
    isRun = false;
  }
};
