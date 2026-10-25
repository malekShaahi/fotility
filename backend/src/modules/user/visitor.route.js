import express from "express";
import * as visitorController from "./controllers/analyitc.controller.js";
import validate from "../../core/middlewares/validate.js";
import { createVisitor } from "./validations/visitor.validation.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";

const route = express.Router();

route.post(
  "/events",
  validate(createVisitor),
  visitorController.visitorCounting,
);

route.get(
  "/count",
  isAuthicated,
  authorize("admin"),
  visitorController.getVistorCount,
);

export default route;
