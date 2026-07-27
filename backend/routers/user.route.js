import express from "express";
import * as userController from "../controller/user.controller.js";
import * as authController from "../controller/auth.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";
import authorize from "../middlewares/authorize.js";
const route = express.Router();

// auth routes
route.post("/register", authController.register);
route.post("/login", authController.login);
route.get("/logout", isAuthicated, authController.logout);
route.post("/change-password", isAuthicated, authController.changePassword);
route.post("/forgot-password", authController.forgotPassword);
route.patch("/reset-password/:token", authController.resetPassword);
route.get("/verify-email/:token", authController.verifyEmail);
route.post("/resend-email", authController.resendEmail);

// user routes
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

// get user Sessions
route.get("/users/sessions", isAuthicated, userController.getAllSessions);
route.patch(
  "/users/session/:session",
  isAuthicated,
  userController.removeSession,
);

// admin routes

route.get(
  "/users",
  isAuthicated,
  authorize("admin"),
  userController.getAllUser,
);

route
  .route("/users/:id")
  .get(isAuthicated, authorize("admin"), userController.getUser)
  .patch(isAuthicated, authorize("admin"), userController.updateUserWithId);

// Ban User
route.patch(
  "/users/:id/ban",
  isAuthicated,
  authorize("admin"),
  userController.banUser,
);

export default route;
