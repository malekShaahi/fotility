import mongoose from "mongoose";

const TeamInfo = new mongoose.Schema({
  country: String,
  gender: String,
  id: Number,
  name: String,
  seopath: String,
  primaryLeagueId: Number,
  primaryLeagueName: String,
  teamLogo: String,
});

export default mongoose.model("TeamInfo", TeamInfo);
