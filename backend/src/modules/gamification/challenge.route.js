import express from "express";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import * as challenegeController from "./controllers/challenge.controller.js";

const route = express.Router();

route.get("/", isAuthicated, challenegeController.todayChallenegs);
route.post("/activity", isAuthicated, challenegeController.activity);
route.get("/me", isAuthicated, challenegeController.todayCompletedChallenges);

export default route;
