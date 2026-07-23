import express from "express";
import * as userController from "../controller/user.controller.js";
import isAuthicated from "../middlewares/isAuthicated.js";
const route = express.Router();

route.post("/register", userController.register);
route.post("/login", userController.login);
route.get("/me", isAuthicated, userController.getMe);
route.get("/logout", isAuthicated, userController.logout);

export default route;
