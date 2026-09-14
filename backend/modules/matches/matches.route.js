import express from "express";
import * as matchController from "./controllers/matches.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route.get("/matches/today", matchController.getAllTodayMatch);
route.get("/matches/live", matchController.liveMatches);
route.get("/matches", matchController.getMatchWithDate);
route.post(
  "/matche/prediction",
  isAuthicated,
  matchController.predictionCreateMatch,
);
route.get(
  "/matche/:id/prediction",
  isAuthicated,
  matchController.getPredictionMatch,
);
route.get("/matches/:id", matchController.getMatchDetail);

export default route;
