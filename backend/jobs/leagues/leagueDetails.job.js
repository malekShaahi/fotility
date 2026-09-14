import cron from "node-cron";
import { updateAllLeaguesDetails } from "../../modules/leagues/sync/leagueDetail.sync.js";

export function registerLeagueDetailJob() {
  cron.schedule("0 */6 * * *", async () => {
    await updateAllLeaguesDetails();
  });
}
