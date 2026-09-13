import http from "http";
import { app } from "./app.js";
import { initSocket } from "./websocket/index.js";
import { registerEvents } from "./websocket/events.js";
import startScheduler from "./scheduler/index.js";
import dataBase from "./database/db.js";
import logger from "./config/logger.js";

// create http server
const server = http.createServer(app);

// crate Socket server
const io = initSocket(server);

// regiseter events for websocket
registerEvents(io);

// create server
const startServer = async function () {
  await dataBase();
  startScheduler();

  server.listen(process.env.PORT, () => {
    logger.info(`Server started on port ${process.env.PORT}`);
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

const unexpectedErrorHandler = (error) => {
  logger.error(error);
  exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);

process.on("SIGTERM", () => {
  logger.info("SIGTERM received");

  if (server) {
    server.close();
  }
});
