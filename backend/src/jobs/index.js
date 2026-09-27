import { registerLeagueJob } from "./leagues/ leagues.job.js";
import { registerLeagueDetailJob } from "./leagues/leagueDetails.job.js";
import { registerMatchDetailJob } from "./matches/matchDetails.job.js";
import { registerLiveMatchJob } from "./matches/live/findLive.job.js";
import { updateLiveMatchJob } from "./matches/live/updateLiveMatch.job.js";
import { translateTeams } from "./teams/translateTeam.job.js";
import { translatePlayers } from "./players/translatePlayer.job.js";
import { registerTeamDetailJob } from "./teams/teamDetails.job.js";
import { registerPlayerDetailJob } from "./players/teamDetails.job.js";
import logger from "../config/logger.js";

export default function startScheduler() {
  registerLeagueJob();
  registerLeagueDetailJob();
  registerMatchDetailJob();
  registerLiveMatchJob();
  updateLiveMatchJob();
  translateTeams();
  translatePlayers();
  // teams
  registerTeamDetailJob();
  // player
  registerPlayerDetailJob();

  logger.info("✅ Scheduler started");
}
