import fuse from "fuse.js";
import PlayerInfo from "../models/PlayerInfo.js";
import Match from "../models/Match.js";
import League from "../models/League.js";
import TeamInfo from "../models/TeamInfo.js";
import seatchAll from "../services/search.service.js";
import MatchDataEnricher from "../utils/MatchDataEnricher.js";

// search
export const search = async (req, res) => {
  const { name } = req.query;

  try {
    const [players, matches, leagues, teams] = await Promise.all([
      PlayerInfo.find(
        {},
        { name: 1, playerIcon: 1, id: 1, _id: 0, "primaryTeam.teamName": 1 },
      ).lean(),
      Match.find(
        {},
        {
          matchId: 1,
          awayTeam: 1,
          homeTeam: 1,
          finished: 1,
          started: 1,
          cancelled: 1,
          scoreStr: 1,
          utcTime: 1,
          "teams.imageUrl": 1,
        },
      ).lean(),
      League.find({}, { name: 1, id: 1, _id: 0 }).lean(),
      TeamInfo.find({}, { name: 1, id: 1, _id: 0, teamLogo: 1 }).lean(),
    ]);
    const enricher = new MatchDataEnricher();
    const matchesEnricher = await enricher.attachTeams(matches);

    let playerFuseData, matchFuseData, leagueFuseData, teamFuseData;

    const playerFuse = new fuse(players, {
      keys: ["name"],
      threshold: 0.3,
    });
    const matchFuse = new fuse(matchesEnricher, {
      keys: ["awayTeam.name", "homeTeam.name"],
      threshold: 0.3,
    });
    const leagueFuse = new fuse(leagues, {
      keys: ["name"],
      threshold: 0.3,
    });

    const TeamFuse = new fuse(teams, {
      keys: ["name"],
      threshold: 0.3,
    });

    // search on database
    playerFuseData = playerFuse.search(name, { limit: 10 }).map((r) => r.item);
    matchFuseData = matchFuse.search(name, { limit: 10 }).map((r) => r.item);
    leagueFuseData = leagueFuse.search(name, { limit: 10 }).map((r) => r.item);
    teamFuseData = TeamFuse.search(name, { limit: 10 }).map((r) => r.item);

    // if not return anything from db check fotmob and return fotmob data
    const needFotmob = !playerFuseData.length || !matchFuseData.length;

    if (needFotmob) {
      const fotmobData = await seatchAll(name);

      if (!teamFuseData.length) {
        teamFuseData = fotmobData[0].suggestions
          .filter((d) => d.type === "team")
          .slice(0, 10)
          .map((d) => ({
            id: d.id,
            name: d.name,
            teamLogo: `https://images.fotmob.com/image_resources/logo/teamlogo/${d.id}.png`,
          }));
      }

      if (!matchFuseData.length) {
        matchFuseData = fotmobData[0].suggestions
          .filter((d) => d.type === "match")
          .slice(0, 10)
          .map(
            (d) =>
              ({
                matchId: d.id,
                awayTeam: {
                  id: d.awayTeamId,
                  name: d.awayTeamName,
                },
                homeTeam: {
                  id: d.homeTeamId,
                  name: d.homeTeamName,
                },
                cancelled: d.status.cancelled,
                finished: d.status.finished,
                started: d.status.started,
                utcTime: d.status.utcTime,
                teams: [
                  {
                    imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${d.awayTeamId}_small.png`,
                  },
                  {
                    imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${d.homeTeamId}_small.png`,
                  },
                ],
              }) || [],
          );
      }

      if (!playerFuseData.length) {
        playerFuseData = fotmobData[0].suggestions
          .filter((d) => d.type === "player")
          .slice(0, 10)
          .map((d) => ({
            primaryTeam: {
              teamName: d.teamName,
            },
            id: d.id,
            name: d.name,
            playerIcon: `https://images.fotmob.com/image_resources/playerimages/${d.id}.png`,
          }));
      }
    }
    if (!name || name.trim().length < 2) {
      return res.json({
        status: "success",
        players: [],
        match: [],
        league: [],
      });
    }
    // return searched data

    return res.status(200).json({
      status: "suceess",
      players: playerFuseData,
      teams: teamFuseData,
      match: matchFuseData,
      league: leagueFuseData,
    });
  } catch (error) {
    console.log(`search error: ${error.message}`);
    return res
      .status(500)
      .json({ status: "error", message: "error in search" });
  }
};
