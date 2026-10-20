import pLimit from "p-limit";
import Match from "../models/Match.js";
import { updateLeagueDetail } from "../../leagues/sync/leagueDetail.sync.js";
import { updateMatchDitail } from "./matchDetail.sync.js";
import { evaluateMatchPredictions } from "../services/prediction.service.js";
import { updatePlayersOnEndMatch } from "../../players/services/updatePlayers.service.js";
import { updateTeamsOnEndMatch } from "../../teams/services/updateTeam.js";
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

    const finishedMatches = matchDetails.filter((match) => match?.finished);

    await Promise.all(
      finishedMatches.map(async ({ matchId, playerIds, teamIds }) => {
        try {
          await evaluateMatchPredictions(matchId);
        } catch (error) {
          logger.error(
            { err: error, matchId },
            "Failed to evaluate predictions",
          );
        }

        try {
          if (teamIds.length) await updateTeamsOnEndMatch(teamIds);
          if (playerIds.length) await updatePlayersOnEndMatch(playerIds);
        } catch (error) {
          logger.error(
            { err: error, matchId },
            "Failed to update teams/players",
          );
        }
      }),
    );
  } catch (error) {
    logger.error(error, "Error in live update");
  } finally {
    isRun = false;
  }
};
