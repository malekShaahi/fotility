import mongoose from "mongoose";

const playerInfoSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true,
  },

  playerIcon: String,
  gender: String,

  isCaptain: Boolean,
  isCoach: Boolean,

  name: String,
  lastName: String,

  status: String,

  team: String,
  teamId: Number,

  country: String,
  age: Number,

  ShirtNumbet: Number,

  position: {
    label: String,
    key: String,
  },

  positionId: String,

  pitchPositionData: {
    right: Number,
    top: Number,
    ratio: Number,
  },
});

playerInfoSchema.index({ id: 1 }, { unique: true });

export default mongoose.model("PlayerInfo", playerInfoSchema);
