import dotenv from "dotenv";
import path from "path";
import joi from "joi";

const __dirname = import.meta.dirname;

dotenv.config({ path: path.join(__dirname, "../.env") });
