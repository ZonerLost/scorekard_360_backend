"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/server.ts (LOCAL ONLY)
const app_1 = __importDefault(require("./app"));
const mongoose_1 = require("./db/mongoose");
const env_1 = require("./config/env");
const logger_1 = require("./config/logger");
async function bootstrap() {
    await (0, mongoose_1.connectMongo)();
    app_1.default.listen(env_1.env.port, () => {
        logger_1.logger.info(`API listening on port ${env_1.env.port} (${env_1.env.nodeEnv})`);
    });
}
bootstrap().catch((err) => {
    logger_1.logger.error("Failed to start server", err);
    process.exit(1);
});
