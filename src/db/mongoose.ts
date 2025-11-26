import mongoose from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

export async function connectMongo() {
  if (cached.conn) return cached.conn;

  if (!env.mongoUri) {
    logger.error("❌ env.mongoUri / MONGO_URI is not defined");
    throw new Error("MONGO_URI is not defined");
  }

  if (!cached.promise) {
    logger.info("⏳ Connecting to MongoDB…");

    cached.promise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 8000, // fail fast instead of 10s buffering
      })
      .then((mongooseInstance) => {
        logger.info("✅ MongoDB connected");
        return mongooseInstance;
      })
      .catch((err) => {
        logger.error("❌ MongoDB connection error", err);
        throw err; // IMPORTANT: no process.exit() in serverless
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
