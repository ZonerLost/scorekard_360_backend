import mongoose from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";

let connectPromise: Promise<typeof mongoose> | null = null;

export async function connectMongo() {
  if (!env.mongoUri) {
    logger.error("MONGO_URI is not defined");
    throw new Error("MONGO_URI is not defined");
  }

  if (mongoose.connection.readyState === 1) {
    logger.info("MongoDB already connected");
    return mongoose;
  }

  if (connectPromise) {
    return connectPromise;
  }

  logger.info("Connecting to MongoDB...");
  connectPromise = mongoose
    .connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    })
    .then((mongooseInstance) => {
      logger.info("MongoDB connected");
      return mongooseInstance;
    })
    .catch((err) => {
      connectPromise = null;
      logger.error("MongoDB connection error", err);
      throw err;
    });

  return connectPromise;
}
