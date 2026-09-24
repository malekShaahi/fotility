import mongoose, { version } from "mongoose";
import axios from "axios";

import league from "../../../integrations/fotmob/services/leagues.service.js";
import catchAsync from "../../../core/utils/catchAsync.js";
import ApiError from "../../../core/errors/ApiError.js";

export const health = (req, res) => {
  return res.status(200).json({
    status: "OK",
    upTime: process.uptime(),
    timestamp: Date.now(),
  });
};

export const checkHealth = catchAsync(async (req, res, next) => {
  const apiKey = req.headers["x-api-key"];

  if (process.env.API_KEY !== apiKey) throw new ApiError(403, "Unauthorized");
  const isDatabaseConnected = mongoose.connection.readyState === 1;
  const availableMemoryMB = (process.availableMemory() / 1024 / 1024).toFixed(
    2,
  );
  let fotmobStatusApi = "Down";

  try {
    const response = await axios.get("https://www.fotmob.com/api/health", {
      timeout: 5000,
    });

    if (response.status === 200) fotmobStatusApi = "OK";
  } catch (error) {
    fotmobStatusApi = "DOWN";
  }

  const isHealthy = isDatabaseConnected && fotmobStatusApi === "OK";

  return res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "OK" : "Error",
    dataBase: {
      name: "MongoDb",
      version: mongoose.version,
      status: isDatabaseConnected ? "connected" : "disConnected",
    },
    api: {
      fotmobApi: fotmobStatusApi,
    },
    serverStatus: {
      cpu: process.cpuUsage(),
      availableMemory: availableMemoryMB,
    },
    upTime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});
