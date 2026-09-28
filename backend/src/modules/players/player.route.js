import express from "express";
import * as playerController from "./controllers/player.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

const route = express.Router();

route
  .route("/:player/follow")
  .post(isAuthicated, playerController.followPlayerController)
  .delete(isAuthicated, playerController.unfollowPlayerController);

route.get("/:id", playerController.getPlayerWithId);
route.get("/profile/:id", playerController.getPlayerProfile);

export default route;
