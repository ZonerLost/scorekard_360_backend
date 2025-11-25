"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const mongoose_1 = require("./db/mongoose");
const env_1 = require("./config/env");
const logger_1 = require("./config/logger");
async function bootstrap() {
    const app = (0, app_1.createApp)();
    await (0, mongoose_1.connectMongo)();
    app.listen(env_1.env.port, () => {
        logger_1.logger.info(`🚀 SSL API running on port ${env_1.env.port} (${env_1.env.nodeEnv})`);
    });
}
bootstrap().catch((err) => {
    logger_1.logger.error("Failed to start server", err);
    process.exit(1);
});
