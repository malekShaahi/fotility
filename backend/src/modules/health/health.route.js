import express from "express";
import * as healthController from "./controllers/health.controller.js";

const route = express.Router();

route.get("/", healthController.health);
route.get("/live", healthController.checkHealth);

export default route;
