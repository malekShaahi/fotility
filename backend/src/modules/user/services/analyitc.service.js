import Analytics from "../models/Analytics.js";
import ApiError from "../../../core/errors/ApiError.js";

export const checkVistorExsists = async (visitorId, { today, tomorrow }) => {
  return !!(await Analytics.findOne({
    visitorId,
    createdAt: { $gte: today, $lt: tomorrow },
  }));
};

export const createVist = async ({ visitorId, event }, req) => {
  const userId = req?.user?._id || null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const checkVisitor = await checkVistorExsists(visitorId, { today, tomorrow });

  if (checkVisitor) throw new ApiError(401, "this visitor exists");

  return Analytics.create({
    visitorId,
    userId,
    event,
  });
};

export const getDialyVistors = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Analytics.aggregate([
    {
      $match: {
        createdAt: { $gte: today },
      },
    },

    {
      $group: {
        _id: null,
        visitorsCount: {
          $sum: 1,
        },
      },
    },
  ]);
};
