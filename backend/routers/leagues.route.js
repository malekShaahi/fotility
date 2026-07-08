import express from "express";

import * as leaguesController from "../controller/leagues.controller.js";

const route = express.Router();

route.get("/leagues", leaguesController.getLeagues);
route.get("/leagues/search", leaguesController.findLeague);
route.get("/leagues/:id", leaguesController.getLeagueDetail);

export default route;
