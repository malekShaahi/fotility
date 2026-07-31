import express from "express";
import * as playerController from "../controller/player.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";

const route = express.Router();

route
  .route("/player/:player/follow")
  .post(isAuthicated, playerController.followPlayer)
  .delete(isAuthicated, playerController.unfollowPlayer);

export default route;
