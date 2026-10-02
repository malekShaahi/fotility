import mongoose from "mongoose";

const teamRefSchema = new mongoose.Schema({ id: Number }, { _id: false });

const eventTeamDitails = new mongoose.Schema(
  {
    fifaRank: Number,
    imageUrl: String,
  },
  { _id: false },
);

const matchSchema = new mongoose.Schema({
  matchId: { type: String, required: true },
  leagueId: { type: Number, required: true },
  season: String,
  round: String,
  roundName: mongoose.Schema.Types.Mixed,
  group: { type: String, default: null },
  homeTeam: teamRefSchema,
  awayTeam: teamRefSchema,
  utcTime: Date,
  finished: Boolean,
  started: Boolean,
  cancelled: Boolean,
  scoreStr: String,
  liveTime: {
    addedTime: Number,
    basePeriod: Number,
    long: String,
    longKey: String,
    maxTime: Number,
    short: String,
    shortKey: String,
  },
  statusShort: String,
  statusLong: String,
  pageUrl: String,
  // teams: [eventTeamDitails],
  fotmobEtag: String,
});

matchSchema.index(
  {
    matchId: 1,
    started: 1,
    finished: 1,
    cancelled: 1,
    leagueId: 1,
    utcTime: 1,
    fotmobEtag: 1,
  },
  { unique: true },
);

export default mongoose.model("Match", matchSchema);
