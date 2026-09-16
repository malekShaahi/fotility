import express from "express";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";
import * as themeController from "./controllers/theme.controller.js";

const route = express.Router();

route.post(
  "/theme/create",
  isAuthicated,
  authorize("admin"),
  themeController.addTheme,
);
route.get("/themes", isAuthicated, themeController.getAllThems);

route.delete(
  "/themes/:name/delete",
  isAuthicated,
  authorize("admin"),
  themeController.deleteTheme,
);

export default route;
