import cron from "node-cron";
import { translateTeamInfo } from "../../modules/teams/services/teamInfo.translate.js";

export function translateTeams() {
  cron.schedule("0 2 * * *", async () => {
    await translateTeamInfo();
  });
}
