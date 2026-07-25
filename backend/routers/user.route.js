import express from "express";
import * as userController from "../controller/user.controller.js";
import * as authController from "../controller/auth.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";
import authorize from "../middlewares/authorize.js";
const route = express.Router();

route.post("/register", authController.register);
route.post("/login", authController.login);
route.get("/logout", isAuthicated, authController.logout);
route.post("/change-password", isAuthicated, authController.changePassword);
route.post("/forgot-password", authController.forgotPassword);
route.patch("/reset-password/:token", authController.resetPassword);

route
  .route("/me")
  .get(
    isAuthicated,
    authorize("admin", "user", "premium"),
    userController.getMe,
  )
  .patch(
    isAuthicated,
    authorize("admin", "user", "premium"),
    userController.updateMe,
  )
  .delete(
    isAuthicated,
    authorize("admin", "user", "premium"),
    userController.deleteMe,
  );

export default route;
