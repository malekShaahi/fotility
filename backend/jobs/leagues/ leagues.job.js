import cron from "node-cron";
import { updateLeagues } from "../../modules/leagues/sync/league.sync.js";

export function registerLeagueJob() {
  cron.schedule("0 2 * * *", async () => {
    await updateLeagues();
  });
}
