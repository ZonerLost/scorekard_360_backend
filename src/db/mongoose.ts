import mongoose from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";

export async function connectMongo() {
  try {
    await mongoose.connect(env.mongoUri);
    logger.info("✅ MongoDB connected");
  } catch (err) {
    logger.error("❌ MongoDB connection error", err);
    process.exit(1);
  }
}
