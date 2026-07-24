import express from "express";
import * as userController from "../controller/user.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";
import authorize from "../middlewares/authorize.js";
const route = express.Router();

route.post("/register", userController.register);
route.post("/login", userController.login);
route.get(
  "/me",
  isAuthicated,
  authorize("admin", "user"),
  userController.getMe,
);
route.get("/logout", isAuthicated, userController.logout);
route.post("/change-password", isAuthicated, userController.changePassword);
route.post("/forgot-password", userController.forgotPassword);
route.patch("/reset-password/:userId/:token", userController.resetPassword);

export default route;
