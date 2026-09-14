import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import { Routes } from "./routers/index.js";

// Routers
import leaguesRoute from "./modules/leagues/leagues.route.js";
import matchesRoute from "./modules/matches/matches.route.js";
import userRoute from "./modules/user/user.route.js";
import authRoute from "./modules/auth/auth.route.js";
import syncRoute from "./modules/matches/sync/sync.route.js";
import playerRoute from "./modules/players/player.route.js";
import searchRoute from "./modules/search/search.router.js";
import teamRoute from "./modules/teams/team.route.js";
import ChallengeRoute from "./modules/gamification/challenge.route.js";
import themeRoute from "./modules/theme/theme.route.js";
import healthRoute from "./modules/health/health.route.js";
// error handler
import ApiError from "./core/errors/ApiError.js";
import { errorConvert, errorHandeler } from "./core/errors/error.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// call liberays
dotenv.config({ path: ".env" });
const app = express();

// middelware setup

Routes.init(app);

// upload images

// app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use(express.static(path.join(__dirname, "./public")));
app.use("/uploads", express.static("/uploads"));

// Difine simple route
app.use("/api/v1/", leaguesRoute);
app.use("/api/v1/", matchesRoute);
app.use("/api/v1/", userRoute);
app.use("/api/v1/", authRoute);
app.use("/api/v1/", syncRoute);
app.use("/api/v1/", playerRoute);
app.use("/api/v1/", searchRoute);
app.use("/api/v1/", teamRoute);
app.use("/api/v1/", ChallengeRoute);
app.use("/api/v1/", themeRoute);
app.use("/api/", healthRoute);

// React fallback
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(__dirname, "./public/index.html"));
});

app.use((rea, res, next) => {
  next(new ApiError(404, "Not Found"));
});

// Handled Errors
app.use(errorConvert);
app.use(errorHandeler);

export { app };
