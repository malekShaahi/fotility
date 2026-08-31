import express from "express";
import compression from "compression";
import dotenv from "dotenv";
import cors from "cors";
import http from "http";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import dataBase from "./database/db.js";
import startScheduler from "./scheduler/index.js";
import { initSocket } from "./websocket/index.js";
import { registerEvents } from "./websocket/events.js";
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

import ApiError from "./utils/ApiError.js";
import { errorConvert, errorHandeler } from "./middlewares/error.js";
import logger from "./config/logger.js";
// call liberays
dotenv.config({ path: ".env" });
const app = express();
// create http server
const server = http.createServer(app);

// crate Socket server
const io = initSocket(server);

// regiseter events for websocket
registerEvents(io);

// middelware setup
app.use(compression({ threshold: "5kb" }));

if (process.env.NODE_APP === "development") app.use(morgan("dev"));

app.use(pinoHttp({ logger }));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// CORS configuration
const corsOptions = {
  // origin: ["http://localhost:5174", "http://localhost:5173"],
  origin: "http://fotility.ir",
  credentials: true,
};
app.use(cors(corsOptions));

// upload images

// app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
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

app.use((rea, res, next) => {
  next(new ApiError(404, "Not Found"));
});

app.use(errorConvert);

app.use(errorHandeler);
// create server
const startServer = async function () {
  await dataBase();
  startScheduler();

  server.listen(process.env.PORT, () => {
    logger.info(`Server started on port ${process.env.PORT}`);
  });
};
startServer();
