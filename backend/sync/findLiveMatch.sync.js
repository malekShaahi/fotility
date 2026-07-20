import Match from "../models/Match.js";

export const updateLiveMatch = async () => {
  try {
    const now = new Date();
    console.log(now);

    const result = await Match.updateMany(
      {
        utcTime: { $lte: now },
        started: false,
        finished: false,
        cancelled: false,
      },
      { $set: { started: true } },
    );

    if (result.modifiedCount === 0) return;

    console.log(`Started ${result.modifiedCount} matches`);
  } catch (error) {
    console.error(" Error in updateLiveMatch:", error);
  }
};
