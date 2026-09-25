import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import { InitMiddleware } from "./src/core/middlewares/index.js";

// Routers
import route from "./src/routers/index.js";
// error handler
import ApiError from "./src/core/errors/ApiError.js";
import { errorConvert, errorHandeler } from "./src/core/errors/error.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// call liberays

const app = express();

// middelware setup

InitMiddleware.init(app);

// upload images

// app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use(express.static(path.join(__dirname, "./public")));
app.use("/uploads", express.static("/uploads"));

// Difine simple route
app.use("/api/v1/", route);

// React fallback
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(__dirname, "./public/index.html"));
});

app.use((rea, res, next) => {
  next(
    new ApiError(
      404,
      `Not Found this ${req.originalUrl} with this method ${req.method}`,
    ),
  );
});

// Handled Errors
app.use(errorConvert);
app.use(errorHandeler);

export { app };
