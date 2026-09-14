import cron from "node-cron";
import { tranaltePlayerInfo } from "../../modules/players/services/playerInfo.translate.js";

export function translatePlayers() {
  cron.schedule("0 2 * * *", async () => {
    await tranaltePlayerInfo();
  });
}
