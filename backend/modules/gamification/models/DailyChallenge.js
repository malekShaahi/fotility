import mongoose from "mongoose";

const dailyChallenageSchema = new mongoose.Schema(
  {
    // title: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ["team_view", "player_view", "match_view"],
    },
    target: {
      type: Number,
      required: true,
      min: 1,
    },
    rewardXp: {
      type: Number,
      required: true,
      min: 10,
    },
    date: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("DailyChallenage", dailyChallenageSchema);
