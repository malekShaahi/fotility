import DailyChallenge from "../models/DailyChallenge.js";
import UserChallenege from "../models/UserChallenege.js";
import { addXp } from "./xp.service.js";

// crate radnom numbers
const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1) + min);

// create challenages
export const genrateTodayChallenages = async (date) => {
  const types = ["team_view", "player_view", "match_view"];

  const selectedTypes = types.sort(() => Math.random() - 0.5).slice(0, 2);

  const createChallenges = selectedTypes.map((type) => ({
    date,
    type,
    target: randomInt(2, 5),
    rewardXp: randomInt(10, 35),
  }));

  return await DailyChallenge.insertMany(createChallenges);
};

// get challenges
export const getTodayChallenges = async () => {
  // find today
  const startDay = new Date();
  startDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startDay);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const challenges = await DailyChallenge.find({
    date: { $gte: startDay, $lt: tomorrow },
  });

  if (challenges.length) {
    return challenges;
  }

  return await genrateTodayChallenages(startDay);
};

// check challange exists and find user for start challange
export const checkChallnges = async (type, userId) => {
  const startDay = new Date();
  startDay.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startDay);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const challenges = await DailyChallenge.findOne({
    type,
    date: { $gte: startDay, $lt: tomorrow },
  });

  if (!challenges) throw new Error("not found this challenge");

  const userChallenges = await UserChallenege.findOneAndUpdate(
    {
      userId,
      challengeId: challenges.id,
      completed: false,
      progress: { $lt: challenges.target },
    },
    {
      $setOnInsert: {
        userId,
        challengeId: challenges._id,
        completed: false,
      },
      $inc: {
        progress: 1,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  if (!userChallenges)
    return new Error("not found this challenge for this user");

  if (userChallenges.progress >= challenges.target) {
    const completedChallenge = await UserChallenege.findOneAndUpdate(
      {
        userId,
        challengeId: userChallenges.challengeId,
        completed: false,
      },
      {
        completed: true,
        completedAt: Date.now(),
      },
      {
        returnDocument: "after",
      },
    );

    if (completedChallenge) return addXp(userId, challenges.rewardXp);
  }

  return userChallenges;
};
