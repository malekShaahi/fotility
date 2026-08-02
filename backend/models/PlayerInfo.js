import mongoose from "mongoose";

const playerInfoSchema = new mongoose.Schema({
  id: Number,
  playerIcon: String,
  gender: String,
  isCaptain: Boolean,
  isCoach: Boolean,
  name: String,
  status: String,
  team: String,
  country: String,
  teamId: String,
  age: Number,
  position: {
    label: String,
    key: String,
  },
});

export default mongoose.model("PlayerInfo", playerInfoSchema);
