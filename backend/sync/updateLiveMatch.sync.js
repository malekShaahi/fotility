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

    await Promise.all(
      liveMatches.map(async (m) => {
        await updateLeagueDetail(m.leagueId);
        await updateMatchDitail(m.matchId);
      }),
    );
  } catch (error) {
    console.error("Error in live update", error.message);
  } finally {
    isRun = false;
  }
};
