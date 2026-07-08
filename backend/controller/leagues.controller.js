import Fuse from "fuse.js";
import League from "../models/League.js";
import LeagueDetail from "../models/LeagueDetail.js";
import Table from "../models/Table.js";
import Match from "../models/Match.js";
import PlayOffs from "../models/Playoff.js";

export const getLeagues = async (req, res) => {
  try {
    const leagueData = await League.find().select("-_id -__v");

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

export const findLeague = async (req, res) => {
  try {
    const { q } = req.query;

    const leagues = await League.find().select("-_id -__v");

    if (leagues.length === 0)
      return res
        .status(404)
        .json({ status: "fail", message: "not found any league" });

    const fuse = new Fuse(leagues, {
      keys: ["name"],
      threshold: 0.3,
    });

    const resualt = fuse.search(q);
    const leagueId = resualt[0]?.item.id;

    const [tableData, leagueDetailData] = await Promise.all([
      Table.findOne({ leagueId }).select("-_id -__v -legend"),
      LeagueDetail.findOne({ leagueId }).select(
        "-_id -__v -allAvailableSeasons",
      ),
    ]);

    return res
      .status(200)
      .json({ status: "success", resualt: { tableData, leagueDetailData } });
  } catch (error) {
    console.log(`Server Error: ${error}`);

    res.status(500).json({ status: "error", message: error.message });
  }
};

export const getLeagueDetail = async (req, res) => {
  try {
    const id = req.params.id;
    const [tableData, matchData, playOffsData, leagueDetailData] =
      await Promise.all([
        Table.findOne({ leagueId: id }).select("-_id -__v -legend"),
        Match.find({ leagueId: id }).select("-_id -__v -pageUrl"),
        PlayOffs.findOne({ leagueId: id }).select("-_id -__v -pageUrl"),
        LeagueDetail.findOne({ leagueId: id }).select(
          "-_id -__v -allAvailableSeasons",
        ),
      ]);

    if (!tableData || !matchData || !leagueDetailData) {
      return res.status(404).json({
        status: "fail",
        message: "League data not found",
      });
    }

    return res.status(200).json({
      status: "success",
      resualt: { tableData, matchData, playOffsData, leagueDetailData },
    });
  } catch (error) {
    console.log(`Server Error: ${error}`);

    res.status(500).json({ status: "error", message: error.message });
  }
};
