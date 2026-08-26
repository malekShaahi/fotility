import mongoose from "mongoose";
import httpStatus from "http-status";
import ApiError from "../utils/ApiError.js";
import logger from "../config/logger.js";

const errorConvert = (err, req, res, next) => {
  let error = err;
  if (!(error instanceof ApiError)) {
    const statusCode =
      error.statusCode instanceof mongoose.Error
        ? httpStatus.BAD_REQUEST
        : httpStatus.INTERNAL_SERVER_ERROR;

    const message = error.message || httpStatus[statusCode];
    error = new ApiError(statusCode, message, false, err.stack);
  }

  next(error);
};

const errorHandeler = (err, req, res, next) => {
  let { statusCode, message } = err;

  if (process.env.NODE_APP === "production" && !err.isOperational) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    message = httpStatus[httpStatus.INTERNAL_SERVER_ERROR];
  }

  res.locals.messag = err.message;

  const response = {
    code: statusCode,
    message,
    ...(process.env.NODE_APP === "development" && { stack: err.stack }),
  };

  if (process.env.NODE_APP === "development") {
    logger.error(err);
  }

  res.status(statusCode).send(response);
};

export { errorHandeler, errorConvert };
