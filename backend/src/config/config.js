import dotenv from "dotenv";
import path from "path";
import joi from "joi";

const __dirname = import.meta.dirname;

dotenv.config({ path: path.join(__dirname, "../../.env") });

const envVarsSchema = joi
  .object()
  .keys({
    NODE_ENV: joi.string().valid("production", "development").required(),
    PORT: joi.number().default(3000),
    DATABASE_URI: joi.string().required().description("Mongo db url"),
    SECRET_KEY: joi.string().required().description("JWT secret key"),
    JWT_EXPIRES: joi.string().default(30).description("access tokens expire"),
    HEALTH_API_KEY: joi
      .string()
      .required()
      .description("for acces to health endpoint with other client"),
    CLIENT_URL: joi
      .string()
      .default("http://localhost:3000/")
      .description("for send verfiay email"),
    CORS_ORIGINS: joi
      .string()
      .allow("")
      .default("")
      .description("comma-separated allowed CORS origins (defaults to CLIENT_URL)"),
    MAIL_HOST: joi.string().description("server that will send the emails"),
    MAIL_PORT: joi.number().description("port to connect to the email server"),
    MAIL_PASS: joi.string().description("password for email server'"),
    MAIL_USER: joi.string().description("username for email server'"),
    MAX_SESSIONS: joi.number().default(8),
    REDIS_URL: joi
      .string()
      .default("redis://localhost:6379")
      .description("url of connect redis"),
    FOTMOB_COOKIE: joi
      .string()
      .allow("")
      .default("")
      .description("Cookie header sent with FotMob API requests"),
  })
  .unknown();

const { value: envVars, error } = envVarsSchema
  .prefs({ errors: { label: "key" } })
  .validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

export default {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  mongoose: {
    url: envVars.DATABASE_URI,
  },
  jwt: {
    secret: envVars.SECRET_KEY,
    EXPIRES: envVars.JWT_EXPIRES,
  },
  email: {
    smtp: {
      host: envVars.MAIL_HOST,
      port: envVars.MAIL_PORT,
      user: envVars.MAIL_USER,
      pass: envVars.MAIL_PASS,
    },
  },
  health: envVars.HEALTH_API_KEY,
  client: {
    url: envVars.CLIENT_URL,
  },
  cors: {
    origins: (envVars.CORS_ORIGINS || envVars.CLIENT_URL)
      .split(",")
      .map((origin) => origin.trim().replace(/\/$/, ""))
      .filter(Boolean),
  },
  sessions: {
    max: envVars.MAX_SESSIONS,
  },
  redis: {
    url: envVars.REDIS_URL,
  },
  fotmob: {
    cookie: envVars.FOTMOB_COOKIE,
  },
};
