import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import dataBase from "./database/db.js";
import startScheduler from "./scheduler/index.js";
// Routers
import leaguesRoute from "./routers/leagues.route.js";
import matchesRoute from "./routers/matches.route.js";
// call liberays
dotenv.config({ path: ".env" });
const app = express();

// middelware setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS configuration
const corsOptions = {
  origin: "http://localhost:5174",
  origin: "http://localhost:5173",
  credentials: true,
};
app.use(cors());

// Difine simple route

app.use("/api/v1/", leaguesRoute);
app.use("/api/v1/", matchesRoute);

app.use((req, res) => {
  res.status(404).json({
    status: "fail",
    message: "Route not found",
  });
});

// create server
const startServer = async function () {
  await dataBase();
  startScheduler();

  app.listen(process.env.PORT, () => {
    console.log(`Server started on port ${process.env.PORT}`);
  });
};
startServer();
