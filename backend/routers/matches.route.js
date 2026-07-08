import express from "express";
import * as matchController from "../controller/matches.controller.js";

const route = express.Router();

route.get("/matches/today", matchController.getAllTodayMatch);
route.get("/matches/live", matchController.liveMatches);
route.get("/matches", matchController.getMatchWithDate);
route.get("/matches/:id", matchController.getMatchDetail);

export default route;
