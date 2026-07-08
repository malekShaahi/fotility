import mongoose from "mongoose";

const knockoutMatchSchema = new mongoose.Schema(
  {
    matchId: mongoose.Schema.Types.Mixed,
    homeTeamId: Number,
    awayTeamId: Number,
    homeScore: Number,
    awayScore: Number,
    utcTime: Date,
    finished: Boolean,
    scoreStr: String,
    pageUrl: String,
  },
  { _id: false },
);

const matchupSchema = new mongoose.Schema(
  {
    stage: String, // مثلا "1/16"
    drawOrder: Number,
    homeTeamId: Number,
    awayTeamId: Number,
    homeTeam: String,
    awayTeam: String,
    homeScore: Number,
    awayScore: Number,
    winner: Number,
    matches: [knockoutMatchSchema],
  },
  { _id: false },
);

const roundSchema = new mongoose.Schema(
  {
    stage: String,
    participantCount: Number,
    matchups: [matchupSchema],
  },
  { _id: false },
);

const playoffSchema = new mongoose.Schema({
  leagueId: { type: Number, required: true },
  season: { type: String, required: true },
  rounds: [roundSchema],
  updatedAt: { type: Date, default: Date.now },
});

playoffSchema.index({ leagueId: 1, season: 1 }, { unique: true });

export default mongoose.model("Playoff", playoffSchema);
