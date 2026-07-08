import mongoose from "mongoose";
let cachedDBConnecton = null;
const dataBase = async () => {
  try {
    if (cachedDBConnecton) return cachedDBConnecton;
    const conn = await mongoose.connect(process.env.DATABASE_URI);
    cachedDBConnecton = conn;
    console.log(`Data Base Connected:\ndbname:${conn.connection.name}
    `);
    return conn;
  } catch (error) {
    console.error(`💢 Data Base Connectios Error: ${error.message}`);
    process.exit(1);
  }
};

export default dataBase;
