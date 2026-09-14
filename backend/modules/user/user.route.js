import express from "express";
import * as userController from "./controllers/user.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";
import authorize from "../../core/middlewares/authorize.js";
import upload from "../../core/middlewares/multer.middleware.js";
const route = express.Router();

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
