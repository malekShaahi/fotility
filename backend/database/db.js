import mongoose from "mongoose";
import logger from "../config/logger.js";
let cachedDBConnecton = null;
const dataBase = async () => {
  try {
    if (cachedDBConnecton) return cachedDBConnecton;
    const conn = await mongoose.connect(process.env.DATABASE_URI);
    cachedDBConnecton = conn;
    logger.info(`Data Base Connected: dbname:${conn.connection.name}`);
    return conn;
  } catch (error) {
    logger.error(error, `💢 Data Base Connectios Error`);
    process.exit(1);
  }
};

export default dataBase;
