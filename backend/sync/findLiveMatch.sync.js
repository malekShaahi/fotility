import Match from "../models/Match.js";

export const updateLiveMatch = async () => {
  try {
    const now = new Date();
    console.log(now);

    const matches = await Match.find({
      utcTime: { $lte: now },
      started: false,
    });

    if (matches.length === 0) return;

    for (const match of matches) {
      if (match.cancelled === true) continue;
      match.started = true;
      await match.save();

      console.log(`started game:: ${match.matchId}`);
    }
  } catch (error) {
    console.error(" Error in updateLiveMatch:", error);
  }
};
