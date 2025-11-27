"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectMongo = connectMongo;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("../config/env");
const logger_1 = require("../config/logger");
let connectPromise = null;
async function connectMongo() {
    if (!env_1.env.mongoUri) {
        logger_1.logger.error("MONGO_URI is not defined");
        throw new Error("MONGO_URI is not defined");
    }
    if (mongoose_1.default.connection.readyState === 1) {
        logger_1.logger.info("MongoDB already connected");
        return mongoose_1.default;
    }
    if (connectPromise) {
        return connectPromise;
    }
    logger_1.logger.info("Connecting to MongoDB...");
    connectPromise = mongoose_1.default
        .connect(env_1.env.mongoUri, {
        serverSelectionTimeoutMS: 8000,
    })
        .then((mongooseInstance) => {
        logger_1.logger.info("MongoDB connected");
        return mongooseInstance;
    })
        .catch((err) => {
        connectPromise = null;
        logger_1.logger.error("MongoDB connection error", err);
        throw err;
    });
    return connectPromise;
}
