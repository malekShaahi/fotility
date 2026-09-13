import cron from "node-cron";
import { tranaltePlayerInfo } from "../../translate/playerInfo.translate.js";

export function translatePlayers() {
  cron.schedule("0 2 * * *", async () => {
    await tranaltePlayerInfo();
  });
}
