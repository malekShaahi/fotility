import cron from "node-cron";
import { translateTeamInfo } from "../translate/teamInfo.tramslate";

export function translateTeams() {
  cron.schedule("0 2 * * *", async () => {
    await translateTeamInfo();
  });
}
