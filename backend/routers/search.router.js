import express from "express";
import * as searchController from "../controller/search.controller.js";

const route = express.Router();

route.get("/search", searchController.search);

export default route;
