import logger from "../../../config/logger.js";
import Activity from "../models/Activity.js";
import { checkChallnges } from "./challeange.service.js";

export const recordActivity = async (userId, type, targetId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    const checkActiviti = await Activity.findOne({
      userId,
      type,
      targetId,
      day: today,
    });

    if (checkActiviti) throw new Error("you visited this route");
    const activity = await Activity.findOneAndUpdate(
      {
        userId,
        type,
        targetId,
        day: today,
      },
      {
        userId,
        type,
        targetId,
      },
      {
        upsert: true,
        returnDocument: "after",
      },
    );

    if (!activity) throw new Error("error in create activity");

    return await checkChallnges(activity.type, activity.userId);
  } catch (error) {
    if (error.code === 11000) throw "duplicate key error";

    logger.error(error, "Activiry service error");
  }
};
