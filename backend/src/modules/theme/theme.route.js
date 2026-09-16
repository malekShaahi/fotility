import express from "express";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";
import * as themeController from "./controllers/theme.controller.js";

const route = express.Router();

route.post(
  "/create",
  isAuthicated,
  authorize("admin"),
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
