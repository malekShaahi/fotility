import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import { Routes } from "./routers/index.js";

// Routers
import leaguesRoute from "./routers/leagues.route.js";
import matchesRoute from "./routers/matches.route.js";
import userRoute from "./routers/user.route.js";
import syncRoute from "./routers/sync.route.js";
import playerRoute from "./routers/player.route.js";
import seatchRoute from "./routers/search.router.js";
import teamRoute from "./routers/team.route.js";
import ChallengeRoute from "./routers/challenge.route.js";
import themeRoute from "./routers/theme.route.js";
import healthRoute from "./routers/health.route.js";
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
app.use("/api/v1/", syncRoute);
app.use("/api/v1/", playerRoute);
app.use("/api/v1/", seatchRoute);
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
