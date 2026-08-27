import mongoose from "mongoose";

const TeamInfo = new mongoose.Schema({
  country: String,
  gender: String,
  id: {
    type: Number,
    required: true,
  },
  nameFa: String,
  name: String,
  seopath: String,
  primaryLeagueId: Number,
  primaryLeagueName: String,
  teamLogo: String,
});

TeamInfo.index({ id: 1 }, { unique: true });
export default mongoose.model("TeamInfo", TeamInfo);
