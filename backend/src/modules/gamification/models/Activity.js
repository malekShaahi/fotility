import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["team_view", "player_view", "match_view"],
    },
    targetId: {
      type: Number,
      required: true,
    },
    day: {
      type: Date,
      default: function () {
        const startDate = new Date();
        startDate.setHours(0, 0, 0, 0);

        return startDate;
      },
    },
  },
  { timestamps: true },
);

activitySchema.index(
  { userId: 1, type: 1, targetId: 1, day: 1 },
  { unique: true },
);

export default mongoose.model("Activity", activitySchema);
