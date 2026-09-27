import cron from "node-cron";
import { updateAllPlayerDetails } from "../../modules/players/sync/playerDetail.sync.js";

export function registerPlayerDetailJob() {
  cron.schedule("0 */6 * * *", async () => {
    await updateAllPlayerDetails();
  });
}
