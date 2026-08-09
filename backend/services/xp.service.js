import User from "../models/User.js";

// get level requaired for level up
export const getLevelThreshold = (level) => {
  if (level <= 0) return;

  return Math.floor(100 * Math.pow(level - 1, 1.5));
};

export const getLevelFromXp = (xp) => {
  let level = 1;

  while (getLevelThreshold(level + 1) <= xp) {
    level++;
  }

  return level;
};

export const addXp = async (userId, amount) => {
  const user = await User.findById(userId);

  if (!user) throw new Error("not found this user");

  user.xp += amount;
  const oldLevel = user.level;

  const newXp = user.xp + amount;

  user.level = getLevelFromXp(newXp);

  await user.save({ validateBeforeSave: false });

  return {
    xp: user.xp,
    level: user.level,
    levelUp: oldLevel < user.level,
  };
};
