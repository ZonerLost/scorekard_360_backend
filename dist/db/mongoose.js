"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectMongo = connectMongo;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("../config/env");
const logger_1 = require("../config/logger");
let cached = global.mongoose;
if (!cached) {
    cached = global.mongoose = { conn: null, promise: null };
}
async function connectMongo() {
    if (cached.conn) {
        return cached.conn;
    }
    if (!env_1.env.mongoUri) {
        logger_1.logger.error("❌ env.mongoUri / MONGO_URI is not defined");
        throw new Error("MONGO_URI is not defined");
    }
    if (!cached.promise) {
        logger_1.logger.info("⏳ Connecting to MongoDB…");
        cached.promise = mongoose_1.default
            .connect(env_1.env.mongoUri, {
            serverSelectionTimeoutMS: 8000,
        })
            .then((mongooseInstance) => {
            logger_1.logger.info("✅ MongoDB connected");
            return mongooseInstance;
        })
            .catch((err) => {
            logger_1.logger.error("❌ MongoDB connection error", err);
            throw err;
        });
    }
    cached.conn = await cached.promise;
    return cached.conn;
}
