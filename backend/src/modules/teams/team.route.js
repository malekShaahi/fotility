import express from "express";
import * as teamController from "./controllers/team.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route
  .route("/team/:teamId/follow")
  .post(isAuthicated, teamController.followTeam)
  .delete(isAuthicated, teamController.unFollowTeam);

route.get("/team/:id", teamController.getTeamWithId);

export default route;
