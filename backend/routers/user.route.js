import express from "express";
import { rateLimit } from "express-rate-limit";
import * as userController from "../controller/user.controller.js";
import * as authController from "../controller/auth.controller.js";
import isAuthicated from "../core/middlewares/isAuthicated.js";
import authorize from "../core/middlewares/authorize.js";
import upload from "../core/middlewares/multer.middleware.js";
const route = express.Router();

const loginRateLimit = rateLimit({
  windowMs: 3 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "fail",
    message: "Too many requests, please try again later.",
  },
});

// auth routes
route.post("/register", loginRateLimit, authController.register);
route.post("/login", loginRateLimit, authController.login);
route.get("/logout", isAuthicated, authController.logout);
route.post("/change-password", isAuthicated, authController.changePassword);
route.post("/forgot-password", authController.forgotPassword);
route.patch("/reset-password/:token", authController.resetPassword);
route.get("/verify-email/:token", authController.verifyEmail);
route.post("/resend-email", loginRateLimit, authController.resendEmail);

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

// set active theme

route.delete("/user/theme/remove", isAuthicated, userController.deleteTheme);

route.patch(
  "/user/theme/:name/active",
  isAuthicated,
  authorize("admin", "premium"),
  userController.setActiveTheme,
);

// admin routes

route
  .route("/users")
  .post(isAuthicated, authorize("admin"), userController.getUser)
  .get(isAuthicated, authorize("admin"), userController.getAllUser);

route
  .route("/users/:id")
  .patch(isAuthicated, authorize("admin"), userController.updateUserWithId);

// Ban User
route.patch(
  "/users/:id/ban",
  isAuthicated,
  authorize("admin"),
  userController.banUser,
);

// upload profile

route.patch(
  "/users/upload/profile",
  isAuthicated,
  upload.single("avatar"),
  userController.uploadImageProfile,
);

export default route;
