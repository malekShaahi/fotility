import express from "express";
import * as userController from "./controllers/user.controller.js";
import validate from "../../core/middlewares/validate.js";
import {
  updateUser,
  validQuery,
  getUser,
  banUser,
  updateUserByAdmin,
} from "./validations/user.validation.js";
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
    validate(updateUser),
    authorize("admin", "user", "premium"),
    userController.updateMe,
  )
  .delete(
    isAuthicated,
    authorize("admin", "user", "premium"),
    userController.deleteMe,
  );

// get user Sessions
route.get("/sessions", isAuthicated, userController.getAllSessions);
route.patch("/session/:session", isAuthicated, userController.removeSession);

// set active theme

route.delete("/theme/remove", isAuthicated, userController.deleteTheme);

route.patch(
  "/theme/:name/active",
  isAuthicated,
  authorize("admin", "premium"),
  userController.setActiveTheme,
);

// admin routes

route
  .route("/")
  .post(
    isAuthicated,
    authorize("admin"),
    validate(getUser),
    userController.getUser,
  )
  .get(
    isAuthicated,
    authorize("admin"),
    validate(validQuery),
    userController.getAllUser,
  );

route
  .route("/:id")
  .patch(
    isAuthicated,
    authorize("admin"),
    validate(updateUserByAdmin),
    userController.updateUserWithId,
  );

// Ban User
route.patch(
  "/:id/ban",
  isAuthicated,
  authorize("admin"),
  validate(banUser),
  userController.banUser,
);

// upload profile

route.patch(
  "/me/upload/profile",
  isAuthicated,
  upload.single("avatar"),
  userController.uploadImageProfile,
);

export default route;
