import express from "express";

import * as leaguesController from "./controllers/leagues.controller.js";

import { matchRateLimiter } from "../../core/middlewares/rateLimit.middleware.js";

const route = express.Router();

route.use(matchRateLimiter);
route.get("/", leaguesController.getLeagues);
route.get("/:id", leaguesController.getLeagueDetail);

export default route;
