import mongoose from "mongoose";

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    matchId: {
      type: String,
      required: true,
    },

    homeScore: {
      type: Number,
      max: [25, "You cannot predict a number higher than 25."],
      min: [0, "Score cannot be negative."],
      required: true,
    },
    awayScore: {
      type: Number,
      max: [25, "You cannot predict a number higher than 25."],
      min: [0, "Score cannot be negative."],
      required: true,
    },
    points: Number,
    evaluated: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

predictionSchema.index({ matchId: 1, userId: 1 }, { unique: true });

export default mongoose.model("Prediction", predictionSchema);
