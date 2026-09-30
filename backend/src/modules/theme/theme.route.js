import express from "express";
import validate from "../../core/middlewares/validate.js";
import { validationTheme } from "./validations/theme.validation.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";
import * as themeController from "./controllers/theme.controller.js";

const route = express.Router();

route.post(
  "/create",
  isAuthicated,
  authorize("admin"),
  validate(validationTheme),
  themeController.addTheme,
);
route.get("/", isAuthicated, themeController.getAllThems);

route.delete(
  "/:name/delete",
  isAuthicated,
  authorize("admin"),
  themeController.deleteTheme,
);

export default route;
