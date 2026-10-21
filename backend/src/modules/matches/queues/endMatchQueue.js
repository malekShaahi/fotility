import pLimit from "p-limit";
import { updatePlayersOnEndMatch } from "../../players/services/updatePlayers.service.js";
import { updateTeamsOnEndMatch } from "../../teams/services/updateTeam.js";
import logger from "../../../config/logger.js";

const TIME_FOR_UPDATE = 5 * 60 * 1000;

const queue = new Map();

export const addMatchToQueue = ({ matchId, playerIds, teamIds }) => {
  if (queue.has(matchId)) return;

  const timer = setTimeout(() => processMatch(matchId), TIME_FOR_UPDATE);

  queue.set(matchId, {
    playerIds,
    teamIds,
    timer,
  });
};

const processMatch = async (matchId) => {
  const entry = queue.get(matchId);
  if (!entry) return;

  queue.delete(entry);

  const { playerIds, teamIds } = entry;

  const tasks = [
    {
      name: "players",
      run: () => updatePlayersOnEndMatch(playerIds),
    },
    {
      name: "teams",
      run: () => updateTeamsOnEndMatch(teamIds),
    },
  ].filter(Boolean);

  const results = await Promise.allSettled(tasks.map((t) => t.run()));

  results.forEach((result, i) => {
    if (result.status === "rejected")
      logger.error(
        `[matchQueue] ${tasks[i].name} update failed for match ${matchId}:`,
        result.reason,
      );
  });
};
