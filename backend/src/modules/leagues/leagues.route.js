import express from "express";

import * as leaguesController from "./controllers/leagues.controller.js";

const route = express.Router();

route.get("/", leaguesController.getLeagues);
route.get("/:id", leaguesController.getLeagueDetail);

export default route;
