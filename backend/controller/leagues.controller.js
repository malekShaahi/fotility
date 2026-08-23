import Fuse from "fuse.js";
import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../models/Table.js";
import Match from "../models/Match.js";
import PlayOffs from "../models/Playoff.js";
import MatchDataEnricher from "../utils/MatchDataEnricher.js";

export const getLeagues = async (req, res) => {
  try {
    const leagueData = await League.find().select("-_id -__v").lean();

    if (leagueData.length === 0)
      return res
        .status(404)
        .json({ status: "fail", message: "not found any league" });

    return res.status(200).json({ status: "success", leagueData });
  } catch (error) {
    console.log(`Server error: ${error}`);
    return res.status(500).json({ status: "error", message: error.message });
  }
};

export const getLeagueDetail = async (req, res) => {
  const { page, limit } = req.query;
  try {
    const id = req.params.id;
    const [tableData, matchData, playOffsData, leagueDetailData] =
      await Promise.all([
        Table.findOne({ leagueId: id }).select("-_id -__v -legend").lean(),
        Match.find({ leagueId: id })
          .select("-_id -__v -pageUrl")
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PlayOffs.findOne({ leagueId: id }).select("-_id -__v -pageUrl").lean(),
        LeagueDetail.findOne({ leagueId: id })
          .select("-_id -__v -allAvailableSeasons")
          .lean(),
      ]);

    if (!tableData || !matchData || !leagueDetailData) {
      return res.status(404).json({
        status: "fail",
        message: "League data not found",
      });
    }
    const enricher = new MatchDataEnricher();
    const matches = await enricher.attachTeams(matchData);

    return res.status(200).json({
      status: "success",
      resualt: {
        tableData,
        matchData: matches,
        playOffsData,
        leagueDetailData,
      },
    });
  } catch (error) {
    console.log(`Server Error: ${error}`);

    res.status(500).json({ status: "error", message: error.message });
  }
};
