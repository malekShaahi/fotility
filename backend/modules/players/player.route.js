import express from "express";
import * as playerController from "./controllers/player.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route
  .route("/player/:player/follow")
  .post(isAuthicated, playerController.followPlayer)
  .delete(isAuthicated, playerController.unfollowPlayer);

route.get("/player/:id", playerController.getPlayerWithId);
route.get("/player/profile/:id", playerController.getPlayerProfile);

export default route;
