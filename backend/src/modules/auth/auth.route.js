import express from "express";
import { rateLimit } from "express-rate-limit";
import validate from "../../core/middlewares/validate.js";
import {
  register,
  login,
  changePassword,
  emailRequest,
  resetPassword,
  verifyEmail,
} from "../auth/validations/auth.validation.js";
import * as authController from "./controllers/auth.controller.js";
import isAuthicated from "../../core/middlewares/isAuthicated.js";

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
route.post(
  "/register",
  loginRateLimit,
  validate(register),
  authController.registerController,
);
route.post(
  "/login",
  loginRateLimit,
  validate(login),
  authController.loginController,
);
route.get("/logout", isAuthicated, authController.logoutController);
route.post(
  "/change-password",
  isAuthicated,
  validate(changePassword),
  authController.changePasswordController,
);
route.post(
  "/forgot-password",
  validate(emailRequest),
  authController.forgotPasswordController,
);
route.patch(
  "/reset-password/:token",
  validate(resetPassword),
  authController.resetPasswordController,
);
route.post(
  "/verify-email/:token",
  validate(verifyEmail),
  authController.verifyEmailController,
);
route.post(
  "/resend-email",
  validate(emailRequest),
  loginRateLimit,
  authController.resendEmailController,
);

export default route;
