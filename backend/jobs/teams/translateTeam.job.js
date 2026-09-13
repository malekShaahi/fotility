import cron from "node-cron";
import { translateTeamInfo } from "../../translate/teamInfo.translate.js";

export function translateTeams() {
  cron.schedule("0 2 * * *", async () => {
    await translateTeamInfo();
  });
}
