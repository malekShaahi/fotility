import mongoose from "mongoose";
import httpStatus from "http-status";
import ApiError from "./ApiError.js";
import logger from "../../config/logger.js";
import config from "../../config/config.js";

const errorConvert = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    let statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    let message = "Internal server error.";

    if (err.code === 11000) {
      statusCode = httpStatus.CONFLICT;
      message = "A resource with this value already exists.";
    } else if (err instanceof mongoose.Error.ValidationError) {
      statusCode = httpStatus.BAD_REQUEST;
      message = "Invalid request data.";
    } else if (err instanceof mongoose.Error.CastError) {
      statusCode = httpStatus.BAD_REQUEST;
      message = "Invalid request parameter.";
    }

    error = new ApiError(statusCode, message, false, err.stack);
  }

  next(error);
};

const errorHandeler = (err, req, res, next) => {
  let { statusCode, message } = err;

  if (config.env === "production" && !err.isOperational) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    message = httpStatus[httpStatus.INTERNAL_SERVER_ERROR];
  }

  res.locals.messag = err.message;

  const response = {
    code: statusCode,
    message,
    ...(config.env === "development" && { stack: err.stack }),
  };

  if (config.env === "development") {
    logger.error(err);
  }

  res.status(statusCode).send(response);
};

export { errorHandeler, errorConvert };
