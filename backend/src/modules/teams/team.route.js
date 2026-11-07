import express from "express";
import * as teamController from "./controllers/team.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import { matchRateLimiter } from "../../core/middlewares/rateLimit.middleware.js";

const route = express.Router();

route.use(matchRateLimiter);

route
  .route("/:teamId/follow")
  .post(isAuthicated, teamController.followTeamController)
  .delete(isAuthicated, teamController.unFollowTeamController);

route.get("/:id", teamController.getTeamWithId);

export default route;
