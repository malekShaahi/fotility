import express from "express";
import * as healthController from "../controller/health.controller.js";

const route = express.Router();

route.get("/health", healthController.health);
route.get("/health/live", healthController.checkHealth);

export default route;
