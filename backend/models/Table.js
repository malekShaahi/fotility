import mongoose from "mongoose";

const standingSchema = new mongoose.Schema(
  {
    teamId: Number,
    name: String,
    shortName: String,
    played: Number,
    wins: Number,
    draws: Number,
    losses: Number,
    scoresStr: String,
    goalConDiff: Number,
    pts: Number,
    idx: Number,
    qualColor: String,
  },
  { _id: false },
);

const groupSchema = new mongoose.Schema(
  {
    groupName: String,
    groupLeagueId: Number,
    standings: [standingSchema],
  },
  { _id: false },
);

const legendSchema = new mongoose.Schema(
  {
    title: String,
    tKey: String,
    color: String,
    indices: [Number],
  },
  { _id: false },
);

const tableSchema = new mongoose.Schema({
  leagueId: { type: Number, required: true },
  season: { type: String, required: true },
  legend: [legendSchema],
  groups: [groupSchema],
  updatedAt: { type: Date, default: Date.now },
});

tableSchema.index({ leagueId: 1, season: 1 }, { unique: true });

export default mongoose.model("Table", tableSchema);
