import mongoose, { Mongoose, Schema } from "mongoose";
// اطلاعات تیم
const teamRefSchema = new mongoose.Schema(
  { id: Number, name: String },
  { _id: false },
);

const eventTeamDitails = new mongoose.Schema(
  {
    fifaRank: Number,
    id: Number,
    imageUrl: String,
    name: String,
    score: Number,
  },
  { _id: false },
);

// اطلاعات بازی کن
const playerDitailsRef = new mongoose.Schema(
  {
    id: Number,
    name: String,
  },
  { _id: false },
);

// برای بازی های گذشته ای که از قبل داشتن

const statusRefSchema = new mongoose.Schema(
  {
    awarded: Boolean,
    cancelled: Boolean,
    finished: Boolean,
    scoreStr: String,
  },
  { _id: false },
);

const olderMatchesSchema = new mongoose.Schema(
  [
    {
      away: teamRefSchema,
      finished: Boolean,
      home: teamRefSchema,
      league: {
        name: String,
        id: Number,
      },
      status: statusRefSchema,
      time: {
        utcTime: Date,
      },
    },
  ],
  { _id: false },
);

// ترکیب

const playerLineUpSchema = new mongoose.Schema(
  {
    age: Number,
    countryName: String,
    firstName: String,
    horizontalLayout: {
      height: Number,
      width: Number,
      x: Number,
      y: Number,
    },
    id: Number,
    lastName: String,
    name: String,
    performance: {
      seasonRating: Number,
    },
    positionId: Number,
    primaryTeamId: Number,
    primaryTeamName: String,
    shirtNumber: Number,
    verticalLayout: {
      height: Number,
      with: Number,
      x: Number,
      y: Number,
    },
  },
  { _id: false },
);

const unavailabilitySchema = new mongoose.Schema(
  {
    type: String,
    expectedReturn: String,
    expectedReturnDate: Date,
  },

  { _id: false },
);
const teamLineupSchema = new mongoose.Schema(
  {
    averageStarterAge: Number,
    coach: {
      age: Number,
      countryName: String,
      firstName: String,
      id: Number,
      isCoach: Boolean,
      lastName: String,
      name: String,
      primaryTeamId: Number,
      primaryTeamName: String,
    },
    formation: String,
    id: Number,
    name: String,
    rating: Number,
    starters: [playerLineUpSchema],
    subs: [playerLineUpSchema],
    totalStarterMarketValue: Number,
    unavailable: {
      type: [unavailabilitySchema],
      default: null,
    },
  },
  { _id: false, strict: false },
);

const lineupRefSchema = new mongoose.Schema(
  {
    awayTeam: teamLineupSchema,
    homeTeam: teamLineupSchema,
    matchId: Number,
    source: String,
  },
  { _id: false },
);

// اتفاقات بازی

const statusGameRefSchema = new mongoose.Schema(
  {
    format: String,
    highlighted: String,
    key: String,
    stats: [mongoose.Schema.Types.Mixed],
    title: String,
    type: String,
    title: String,
  },
  { _id: false },
);
const statusGameSchema = new mongoose.Schema(
  {
    Periods: {
      All: {
        stats: [statusGameRefSchema],
      },
      FirstHalf: {
        stats: [statusGameRefSchema],
      },
      SecondHalf: {
        stats: [statusGameRefSchema],
      },
    },
  },
  { _id: false },
);

// زخ داد های بازی
const teamGolsRef = new mongoose.Schema(
  {
    assistInput: String,
    assistKey: String,
    assistPlayerId: Number,
    assistStr: String,
    awayScore: Number,
    eventId: Number,
    firstName: String,
    fullName: String,
    goalDescription: String,
    homeScore: Number,
    isHome: Boolean,
    isPenaltyShootoutEvent: Boolean,
    lastName: String,
    nameStr: String,
    newScore: [Number],
    overloadTime: Number,
    player: playerDitailsRef,
    time: Number,
    timeStr: String,
    type: String,
  },
  { _id: false },
);

// Structure of match facts
const matchFactSwap = new mongoose.Schema(
  {
    id: Number,
    name: String,
  },
  { _id: false },
);

const matchFactEvent = new mongoose.Schema(
  {
    assistInput: String,
    assistKey: String,
    assistPlayerId: Number,
    assistStr: String,
    awayScore: Number,
    eventId: Number,
    fullName: String,
    goalDescription: String,
    homeScore: Number,
    lastName: String,
    newScore: [Number],
    overloadTime: Number,
    overloadTimeStr: String,
    shortName: String,
    time: Number,
    type: String,
    card: String,
    eventId: Number,
    minutesAddedInput: Number,
    minutesAddedKey: String,
    minutesAddedStr: String,
    VAR: {
      decision: {
        key: [String],
        value: [String],
      },
    },
    swap: [matchFactSwap],
  },
  { _id: false },
);

const matchFactStructure = new mongoose.Schema(
  {
    events: {
      events: [matchFactEvent],
      penaltyShootoutEvents: [matchFactEvent],
    },
  },
  { _id: false },
);

// player rating

const playerRatingStats = new mongoose.Schema(
  {
    title: String,
    key: String,
    stats: {
      "FotMob rating": {
        key: String,
        stat: {
          value: Number,
        },
      },
    },
  },
  { _id: false },
);

const playerRatingStructure = new mongoose.Schema(
  {
    id: Number,
    name: String,
    positionId: Number,
    shirtNumber: String,
    stats: [playerRatingStats],
    teamName: String,
    teamId: Number,
  },
  { _id: false },
);

// ساختار کامل
const matchDetailSchema = new mongoose.Schema({
  matchId: String,
  apiHash: String,
  content: {
    h2h: {
      matches: {
        type: [olderMatchesSchema],
        default: [],
      },
      summary: [Number],
    },
    hasPlayoff: Boolean,
    lineup: lineupRefSchema,
    matchFacts: matchFactStructure,
    stats: statusGameSchema,
    playerStats: {
      type: Map,
      of: playerRatingStructure,
    },
  },
  general: {
    awayTeam: teamRefSchema,
    coverageLevel: String,
    finished: Boolean,
    gender: String,
    homeTeam: teamRefSchema,
    leagueId: Number,
    leagueName: String,
    leagueRoundName: String,
    matchId: Number,
    matchName: String,
    matchRound: String,
    matchTimeUTCDate: Date,
    parentLeagueId: Number,
    started: Boolean,
  },
  header: {
    events: {
      awayTeamGoals: [mongoose.Schema.Types.Mixed],
      homeTeamGoals: [mongoose.Schema.Types.Mixed],
      homeTeamRedCards: [mongoose.Schema.Types.Mixed],
      awayTeamRedCards: [mongoose.Schema.Types.Mixed],
    },
    status: {
      awarded: Boolean,
      cancelled: Boolean,
      finished: Boolean,
      numberOfAwayRedCards: Number,
      numberOfHomeRedCards: Number,
      liveTime: {
        addedTime: Number,
        basePeriod: Number,
        long: String,
        maxTime: Number,
        short: String,
      },
      scoreStr: String,
      utcTime: Date,
      started: Boolean,
      reason: {
        long: String,
        longKey: String,
        short: String,
        shortKey: String,
        scoreStr: String,
        started: Boolean,
        utcTime: Date,
      },
    },
    teams: [eventTeamDitails],
  },
});
matchDetailSchema.index({ matchId: 1, apiHash: 1 }, { unique: true });
export default mongoose.model("MatchDetail", matchDetailSchema);
