import mongoose from "mongoose";

// tournament Structure
const tournamentStructure = new mongoose.Schema(
  {
    appearances: String,
    assists: String,
    goals: String,
    isFriendly: Boolean,
    leagueId: Number,
    leagueName: String,
    rating: {
      rating: String,
    },
    seasonName: String,
  },
  { _id: false },
);

// seasonEntries Structure
const seasonEntriesStructure = new mongoose.Schema(
  {
    appearances: String,
    assists: String,
    goals: String,
    rating: {
      rating: String,
    },
    seasonName: String,
    team: String,
    teamGender: String,
    teamId: String,
    tournamentStats: [tournamentStructure],
  },
  { _id: false },
);

// teamEntries Structure

const teamEntriesStructure = new mongoose.Schema({
  active: Boolean,
  appearances: String,
  assists: String,
  goals: String,
  endDate: Date,
  startDate: Date,
  team: String,
  teamGender: String,
  teamId: Number,
});

// stats Structure

const statsStructure = new mongoose.Schema(
  {
    localizedTitleId: String,
    title: String,
    value: mongoose.Schema.Types.Mixed,
  },
  { _id: false },
);

// Market value Structure

const marketValueStructure = new mongoose.Schema({
  currency: String,
  date: Date,
  isPeriodStart: Boolean,
  lowerBound: Number,
  source: String,
  teamId: Number,
  teamName: String,
  upperBound: Number,
  value: Number,
});

// playerInformation Structure
const playerInformationStructure = new mongoose.Schema(
  {
    title: String,
    translationKey: String,
    value: mongoose.Schema.Types.Mixed,
  },
  { _id: false },
);

// nonPrimaryPositions Structure
const nonPrimaryPositionsStructure = new mongoose.Schema(
  {
    key: String,
    label: String,
  },
  { _id: false },
);

// positions Structure
const positionsStructure = new mongoose.Schema(
  {
    isMainPosition: Boolean,
    occurences: Number,
    position: String,
    strPos: nonPrimaryPositionsStructure,
    strPosShort: nonPrimaryPositionsStructure,
  },
  { _id: false },
);
// recentMatches Structure
const recentMatchesStructure = new mongoose.Schema(
  {
    assists: Number,
    awayScore: Number,
    goals: Number,
    homeScore: Number,
    id: Number,
    isHomeTeam: Boolean,
    leagueId: Number,
    leagueName: String,
    lineupPositionId: Number,
    matchDate: {
      utcTime: Date,
    },
    minutesPlayed: Number,
    playedInMatch: Boolean,
    ratingProps: {
      isTopRating: Boolean,
      rating: Number,
      redCards: Number,
      stage: String,
      teamName: String,
      yellowCards: Number,
    },
  },
  { _id: false },
);
// tournaments Structure
const tournamentsStructure = new mongoose.Schema({
  entryId: String,
  hasDeepStats: Boolean,
  name: String,
  tournamentId: Number,
});
// statSeasons Structure
const statSeasonsStructure = new mongoose.Schema({
  seasonName: String,
  tournaments: [tournamentsStructure],
});
// Base
const playerSchema = new mongoose.Schema(
  {
    id: Number,
    followUser: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    playerIcon: {
      type: String,
      default: function () {
        return `https://images.fotmob.com/image_resources/playerimages/${this.id}.png`;
      },
    },
    gender: String,
    isCaptain: Boolean,
    isCoach: Boolean,
    name: String,
    status: String,
    birthDate: {
      utcTime: Date,
    },
    contractEnd: {
      utcTime: Date,
    },
    careerHistory: {
      fullCareer: Boolean,
      careerItems: {
        "national team": {
          seasonEntries: [seasonEntriesStructure],
          teamEntries: [teamEntriesStructure],
        },
        senior: {
          seasonEntries: [seasonEntriesStructure],
          teamEntries: [teamEntriesStructure],
        },
      },
    },
    mainLeague: {
      leagueId: Number,
      leagueName: String,
      season: String,
      stats: [statsStructure],
    },
    marketValues: {
      values: [marketValueStructure],
    },
    nextMatch: {
      awayId: Number,
      awayName: String,
      homeId: Number,
      homeName: String,
      leagueId: Number,
      leagueName: String,
      matchDate: Date,
      matchId: String,
    },
    playerInformation: [playerInformationStructure],
    positionDescription: {
      nonPrimaryPositions: [nonPrimaryPositionsStructure],
      positions: [positionsStructure],
      primaryPosition: { key: String, label: String },
    },
    primaryTeam: {
      onLoan: Boolean,
      teamColors: {
        color: String,
        colorAlternate: String,
        colorAwayAlternate: String,
      },
      teamName: String,
    },
    recentMatches: [recentMatchesStructure],
    statSeasons: [statSeasonsStructure],
  },
  { _id: true },
);

export default mongoose.model("Player", playerSchema);
