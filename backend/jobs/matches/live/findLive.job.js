import cron from "node-cron";
import { updateLiveMatch } from "../../../sync/findLiveMatch.sync.js";

export function registerLiveMatchJob() {
  cron.schedule("*/1 * * * *", async () => {
    await updateLiveMatch();
  });
}
