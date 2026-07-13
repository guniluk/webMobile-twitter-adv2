import mongoose from 'mongoose';
import ENV from './env.js';

let cachedConnection = null;

const dbConnect = async () => {
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(ENV.MONGO_URI);
    cachedConnection = conn;
    console.log(`Database connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error("Database connection failed:", error.message);
    throw error;
  }
};

export default dbConnect;
