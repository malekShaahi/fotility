import cron from "node-cron";
import { updateAllMatchDitail } from "../../sync/matchDetail.sync.js";

export function registerMatchDetailJob() {
  cron.schedule("0 */6 * * *", async () => {
    await updateAllMatchDitail();
  });
}
