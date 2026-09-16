import nodemailer from "nodemailer";
import dotenv from "dotenv";
import config from "../config/config.js";

dotenv.config();

const transporter = nodemailer.createTransport({
  host: config.email.smtp.host,
  port: Number(config.email.smtp.port),
  secure: false,
  auth: {
    user: config.email.smtp.user,
    pass: config.email.smtp.pass,
  },
});

export default transporter;
