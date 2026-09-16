import express from "express";
import * as teamController from "./controllers/team.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route
  .route("/:teamId/follow")
  .post(isAuthicated, teamController.followTeam)
  .delete(isAuthicated, teamController.unFollowTeam);

route.get("/:id", teamController.getTeamWithId);

export default route;
