import express from "express";
import * as matchController from "./controllers/matches.controller.js";
import validate from "../../core/middlewares/validate.js";
import { predictionValidation } from "./validations/match.validation.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import { matchRateLimiter } from "../../core/middlewares/rateLimit.middleware.js";

const route = express.Router();

route.use(matchRateLimiter);

route.get("/today", matchController.getAllTodayMatch);
route.get("/live", matchController.liveMatches);
route.get("/", matchController.getMatchWithDate);
route.post(
  "/prediction",
  isAuthicated,
  validate(predictionValidation),
  matchController.predictionCreateMatch,
);
route.get("/:id/prediction", isAuthicated, matchController.getPredictionMatch);
route.get("/:id", matchController.getMatchDetail);

export default route;
