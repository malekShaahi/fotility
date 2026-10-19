import mongoose from "mongoose";

const lastAndFirstMatchStructure = new mongoose.Schema(
  {
    away: {
      id: Number,
      name: String,
      score: Number,
    },
    home: {
      id: Number,
      name: String,
      score: Number,
    },
    id: Number,
    status: {
      awarded: Boolean,
      cancelled: Boolean,
      finished: Boolean,
      started: Boolean,
      utcTime: Date,
      scoreStr: String,
      reason: {
        long: String,
        longKey: String,
        short: String,
        short: String,
      },
    },
    tournament: {
      leagueId: Number,
      name: String,
      stage: String,
    },
  },
  { _id: false },
);

// coachHistory Structure
const coachHistoryStructure = new mongoose.Schema(
  {
    draw: Number,
    id: Number,
    leagueId: Number,
    leagueName: String,
    loss: Number,
    name: String,
    pointsPerGame: Number,
    season: String,
    win: Number,
    winPercentage: Number,
  },
  { _id: false },
);
// divisions Structure
const divisionsStructure = new mongoose.Schema(
  {
    divisionRank: Number,
    name: String,
    templateId: Number,
  },
  { _id: false },
);
// ranks Structure
const ranksStructure = new mongoose.Schema(
  {
    isConsecutive: Boolean,
    numberOfTeams: Number,
    position: Number,
    seasonName: String,
    templateId: Number,
    tournamentName: String,
    stats: {
      draws: Number,
      loss: Number,
      points: Number,
      wins: Number,
    },
  },
  { _id: false },
);
//trophyList Structure
const trophyListStructure = new mongoose.Schema(
  {
    area: [String],
    ccode: [String],
    name: [String],
    runnerup: [String],
    season_runnerup: [String],
    season_won: [String],
    tournamentTemplateId: [String],
    won: [String],
  },
  { _id: false },
);

// squad Structure
const squadStructure = new mongoose.Schema(
  {
    title: String,
    members: [
      {
        age: String,
        ccode: String,
        cname: String,
        dateOfBirth: Date,
        excludeFromRanking: Boolean,
        height: {
          type: String,
          default: "Not Set",
        },
        id: Number,
        name: String,
        role: {
          fallback: String,
          key: String,
        },
        injured: Boolean,
        injury: {
          expectedReturn: String,
        },
        penalties: Number,
        positionId: Number,
        positionIds: String,
        positionIdsDesc: String,
        rating: Number,
        rcards: Number,
        shirtNumber: Number,
        ycards: Number,
        goals: Number,
        assists: Number,
      },
    ],
  },
  { _id: false },
);

// transfers Structure
const transfersStructure = new mongoose.Schema(
  {
    fromClub: String,
    fromClubFullName: String,
    fromClubId: Number,
    fromDate: Date,
    marketValue: Number,
    name: String,
    onLoan: Boolean,
    playerId: Number,
    position: {
      key: String,
      label: String,
    },
    toClub: String,
    toClubFullName: String,
    toClubId: Number,
    toDate: Date,
    transferDate: Date,
    toClubIcon: {
      type: String,
      default: function () {
        return `https://images.fotmob.com/image_resources/logo/teamlogo/${this.toClubId}.png`;
      },
    },
    fromClubIcon: {
      type: String,
      default: function () {
        return `https://images.fotmob.com/image_resources/logo/teamlogo/${this.fromClubId}.png`;
      },
    },
    transferType: {
      localizationKey: String,
      text: String,
    },
  },
  { _id: false },
);

const TeamSchema = new mongoose.Schema({
  hash: String,
  followUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  details: {
    country: String,
    gender: String,
    id: Number,
    latestSeason: String,
    name: String,
    primaryLeagueId: Number,
    primaryLeagueName: String,
    seopath: String,
  },
  fixtures: {
    allFixtures: {
      lastMatch: [lastAndFirstMatchStructure],
      nextMatch: [lastAndFirstMatchStructure],
    },
  },
  history: {
    coachHistory: [coachHistoryStructure],
    historicalTableData: {
      divisions: [divisionsStructure],
      isValid: Boolean,
      ranks: [ranksStructure],
    },
    teamColorMap: {
      color: String,
      colorAlternate: String,
      colorAway: String,
      colorAwayAlternate: String,
    },
    trophyList: [],
  },
  squad: {
    isNationalTeam: Boolean,
    squad: [squadStructure],
  },
  transfers: {
    allTransfers: [transfersStructure],
    data: {
      "Players in": [transfersStructure],
      "Players out": [transfersStructure],
    },
  },
});

TeamSchema.index({ "details.id": 1 }, { unique: true });

export default mongoose.model("Teams", TeamSchema);
