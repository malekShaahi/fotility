import express from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "url";

import logger from "../../config/logger.js";
import config from "../../config/config.js";

class InitMiddleware {
  static init(app) {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    // Express middleware

    // Compress responses larger than 5KB
    app.use(compression({ threshold: "5kb" }));

    // Log HTTP requests in development
    if (config.env === "development") app.use(morgan("dev"));

    // Add structured HTTP request logging
    app.use(pinoHttp({ logger }));

    // Parse JSON request bodies
    app.use(express.json());

    // Parse cookies from requests
    app.use(cookieParser());

    // Parse URL-encoded request bodies
    app.use(express.urlencoded({ extended: true }));

    // Set security-related HTTP headers
    app.use(
      helmet({
        crossOriginResourcePolicy: {
          policy: "cross-origin",
        },
        contentSecurityPolicy: {
          directives: {
            imgSrc: ["'self'", "data:", "blob:", "https://images.fotmob.com"],
          },
        },
      }),
    );

    // Serve static files from public
    app.use(express.static(path.join(__dirname, "../public")));

    // Configure allowed origins and credentials
    const corsOptions = {
      origin: "http://fotility.ir",
      credentials: true,
    };
    app.use(cors(corsOptions));
  }
}

export { InitMiddleware };
