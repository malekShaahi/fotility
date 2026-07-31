import express from "express";
import * as playerController from "../controller/player.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";

const route = express.Router();

route.post(
  "/player/:player/follow",
  isAuthicated,
  playerController.followPlayer,
);

export default route;
