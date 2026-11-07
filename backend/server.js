import http from "http";
import { app } from "./app.js";
import config from "./src/config/config.js";
import { initSocket } from "./src/websocket/index.js";
import { registerEvents } from "./src/websocket/events.js";
import startScheduler from "./src/jobs/index.js";
import dataBase from "./src/config/db.js";
import logger from "./src/config/logger.js";
import { connectRedis, disconnectRedis } from "./src/redis/cleint.js";

// create http server
const server = http.createServer(app);

// crate Socket server
const io = initSocket(server);

// regiseter events for websocket
registerEvents(io);

// create server
const startServer = async function () {
  await dataBase();
  await connectRedis();
  startScheduler();

  server.listen(config.port, () => {
    logger.info(`Server started on port ${config.port}`);
  });
};
startServer();

const exitHandler = () => {
  if (server) {
    server.close(() => {
      logger.info("Server closed");
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
};

const unexpectedErrorHandler = async (error) => {
  logger.error(error);
  await exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);

process.on("SIGTERM", async () => {
  logger.info("SIGTERM received");

  await disconnectRedis();

  if (server) {
    server.close();
  }
});
