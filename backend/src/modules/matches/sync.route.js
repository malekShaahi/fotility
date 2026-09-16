import express from "express";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";
import * as syncController from "./controllers/syncMatch.controller.js";

const route = express.Router();

route.get(
  "/leagues",
  isAuthicated,
  authorize("admin"),
  syncController.updateAllLeagues,
);

route.get(
  "/league/detail",
  isAuthicated,
  authorize("admin"),
  syncController.syncLeagueDetail,
);

route.get(
  "/league/detail/:leagueId",
  isAuthicated,
  authorize("admin"),
  syncController.syncLeagueDetailWithId,
);

route.get(
  "/matches/detail",
  isAuthicated,
  authorize("admin"),
  syncController.syncMatchDetail,
);

export default route;
