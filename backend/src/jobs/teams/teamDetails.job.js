import cron from "node-cron";
import { updateAllTeamDetails } from "../../modules/teams/sync/teamDetail.sync.js";

export function registerTeamDetailJob() {
  cron.schedule("0 */6 * * *", async () => {
    await updateAllTeamDetails();
  });
}
