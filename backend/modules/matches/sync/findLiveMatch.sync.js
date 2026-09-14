import logger from "../../../config/logger.js";
import Match from "../models/Match.js";

export const updateLiveMatch = async () => {
  try {
    const now = new Date();
    logger.info(`CORN JOB FOR FIND LIVE MATCH ${now}`);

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

    logger.info(`Started ${result.modifiedCount} matches`);
  } catch (error) {
    logger.error(error, "Error in updateLiveMatch:");
  }
};
