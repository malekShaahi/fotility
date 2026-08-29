import { registerLeagueJob } from "./ leagues.job.js";
import { registerLeagueDetailJob } from "./leagueDetails.job.js";
import { registerMatchDetailJob } from "./matchDetails.job.js";
import { registerMatchLogoJob } from "./matchlogo.job.js";
import { registerLiveMatchJob } from "./findLive.job.js";
import { updateLiveMatchJob } from "./updateLiveMatch.job.js";
import { translateTeams } from "./translateTeam.job.js";
import { translatePlayers } from "./translatePlayer.job.js";
import logger from "../config/logger.js";

export default function startScheduler() {
  registerLeagueJob();
  registerLeagueDetailJob();
  registerMatchDetailJob();
  registerLiveMatchJob();
  updateLiveMatchJob();
  translateTeams();
  translatePlayers();

  logger.info("✅ Scheduler started");
}
