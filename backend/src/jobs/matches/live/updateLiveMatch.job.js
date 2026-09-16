import cron from "node-cron";
import { updateLiveMatches } from "../../../modules/matches/sync/updateLiveMatch.sync.js";

export function updateLiveMatchJob() {
  cron.schedule("*/20 * * * * *", async () => {
    await updateLiveMatches();
  });
}
