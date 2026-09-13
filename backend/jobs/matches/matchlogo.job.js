import cron from "node-cron";
import updateLogo from "../../sync/matchImage.sync.js";

export function registerMatchLogoJob() {
  cron.schedule("0 */6 * * *", async () => {
    // await updateLogo();
  });
}
