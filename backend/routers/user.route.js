import express from "express";
import * as userController from "../controller/user.controller.js";
const route = express.Router();

route.post("/register", userController.register);
route.post("/login", userController.login);

export default route;
