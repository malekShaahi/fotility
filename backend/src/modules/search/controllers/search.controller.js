import Fuse from "fuse.js";
import PlayerInfo from "../../players/models/PlayerInfo.js";
import Match from "../../matches/models/Match.js";
import League from "../../leagues/models/League.js";
import TeamInfo from "../../teams/models/TeamInfo.js";
import seatchAll from "../../../integrations/fotmob/services/search.service.js";
import MatchDataEnricher from "../../../core/utils/MatchDataEnricher.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const search = catchAsync(async (req, res) => {
  const name = req.query.name?.trim();

  if (!name || name.length < 2) {
    return res.status(200).json({
      status: "success",
      players: [],
      teams: [],
      match: [],
      league: [],
    });
  }

  const [players, matches, leagues, teams] = await Promise.all([
    PlayerInfo.find(
      {},
      {
        name: 1,
        playerIcon: 1,
        id: 1,
        _id: 0,
        "primaryTeam.teamName": 1,
      },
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
        teams: 1,
      },
    ).lean(),

    League.find(
      {},
      {
        name: 1,
        id: 1,
        _id: 0,
      },
    ).lean(),

    TeamInfo.find(
      {},
      {
        name: 1,
        id: 1,
        _id: 0,
        teamLogo: 1,
      },
    ).lean(),
  ]);

  const enricher = new MatchDataEnricher();
  const matchesEnricher = await enricher.attachTeams(matches);

  const playerFuse = new Fuse(players, {
    keys: ["name"],
    threshold: 0.3,
  });

  const matchFuse = new Fuse(matchesEnricher, {
    keys: ["awayTeam.name", "homeTeam.name"],
    threshold: 0.3,
  });

  const leagueFuse = new Fuse(leagues, {
    keys: ["name"],
    threshold: 0.3,
  });

  const teamFuse = new Fuse(teams, {
    keys: ["name"],
    threshold: 0.3,
  });

  let playerFuseData = playerFuse
    .search(name, { limit: 10 })
    .map((result) => result.item);

  let matchFuseData = matchFuse
    .search(name, { limit: 10 })
    .map((result) => result.item);

  let leagueFuseData = leagueFuse
    .search(name, { limit: 10 })
    .map((result) => result.item);

  let teamFuseData = teamFuse
    .search(name, { limit: 10 })
    .map((result) => result.item);

  const needFotmob =
    !playerFuseData.length ||
    !matchFuseData.length ||
    !leagueFuseData.length ||
    !teamFuseData.length;

  if (needFotmob) {
    const fotmobData = await seatchAll(name);

    const suggestions =
      Array.isArray(fotmobData) && fotmobData[0]?.suggestions
        ? fotmobData[0].suggestions
        : [];

    if (!teamFuseData.length) {
      teamFuseData = suggestions
        .filter((item) => item?.type === "team")
        .slice(0, 10)
        .map((item) => ({
          id: item.id,
          name: item.name,
          teamLogo: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.id}.png`,
        }));
    }

    if (!matchFuseData.length) {
      matchFuseData = suggestions
        .filter((item) => item?.type === "match")
        .slice(0, 10)
        .map((item) => ({
          matchId: item.id,
          awayTeam: {
            id: item.awayTeamId,
            name: item.awayTeamName,
          },
          homeTeam: {
            id: item.homeTeamId,
            name: item.homeTeamName,
          },
          cancelled: item.status?.cancelled ?? false,
          finished: item.status?.finished ?? false,
          started: item.status?.started ?? false,
          utcTime: item.status?.utcTime ?? null,
          teams: [
            {
              imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.awayTeamId}_small.png`,
            },
            {
              imageUrl: `https://images.fotmob.com/image_resources/logo/teamlogo/${item.homeTeamId}_small.png`,
            },
          ],
        }));
    }

    if (!playerFuseData.length) {
      playerFuseData = suggestions
        .filter((item) => item?.type === "player")
        .slice(0, 10)
        .map((item) => ({
          primaryTeam: {
            teamName: item.teamName,
          },
          id: item.id,
          name: item.name,
          playerIcon: `https://images.fotmob.com/image_resources/playerimages/${item.id}.png`,
        }));
    }

    if (!leagueFuseData.length) {
      leagueFuseData = suggestions
        .filter((item) => item?.type === "league")
        .slice(0, 10)
        .map((item) => ({
          id: item.id,
          name: item.name,
        }));
    }
  }

  return res.status(200).json({
    status: "success",
    players: playerFuseData,
    teams: teamFuseData,
    match: matchFuseData,
    league: leagueFuseData,
  });
});
