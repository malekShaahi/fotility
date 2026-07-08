import mongoose from "mongoose";

const topScorerSchema = new mongoose.Schema(
  {
    playerId: Number,
    name: String,
    teamId: Number,
    teamName: String,
    goals: Number,
  },
  { _id: false },
);

const leagueDetailSchema = new mongoose.Schema({
  leagueId: { type: Number, required: true },
  season: { type: String, required: true },
  name: String,
  shortName: String,
  country: String,
  gender: String,
  latestSeason: String,
  leagueColor: String,
  seopath: String,
  allAvailableSeasons: [String],
  topScorer: topScorerSchema,
  updatedAt: { type: Date, default: Date.now },
});

leagueDetailSchema.index({ leagueId: 1, season: 1 }, { unique: true });

export default mongoose.model("LeagueDetail", leagueDetailSchema);
