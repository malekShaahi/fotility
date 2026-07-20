import Match from "../models/Match.js";
import { updateLeagueDetail } from "../sync/leagueDetail.sync.js";
import { updateMatchDitail } from "../sync/matchDetail.sync.js";

let isRun = false;

export const updateLiveMatches = async () => {
  if (isRun) return;

  isRun = true;
  try {
    const liveMatches = await Match.find({
      started: true,
      finished: false,
      cancelled: false,
    });
    if (!liveMatches.length) return;

    const leagueIds = [...new Set(liveMatches.map((match) => match.leagueId))];
    // update leagues
    await Promise.all([
      ...leagueIds.map((id) => updateLeagueDetail(id)),
      ...liveMatches.map((match) => updateMatchDitail(match.matchId)),
    ]);
    // update mathces
    // await Promise.all();
  } catch (error) {
    console.error("Error in live update", error.message);
  } finally {
    isRun = false;
  }
};
