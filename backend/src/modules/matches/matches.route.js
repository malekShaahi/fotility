import express from "express";
import * as matchController from "./controllers/matches.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route.get("/today", matchController.getAllTodayMatch);
route.get("/live", matchController.liveMatches);
route.get("/", matchController.getMatchWithDate);
route.post("/prediction", isAuthicated, matchController.predictionCreateMatch);
route.get("/:id/prediction", isAuthicated, matchController.getPredictionMatch);
route.get("/:id", matchController.getMatchDetail);

export default route;
