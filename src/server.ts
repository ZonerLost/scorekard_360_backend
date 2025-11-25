import { createApp } from "./app";
import { connectMongo } from "./db/mongoose";
import { env } from "./config/env";
import { logger } from "./config/logger";

async function bootstrap() {
  const app = createApp();
  await connectMongo();

  app.listen(env.port, () => {
    logger.info(`🚀 SSL API running on port ${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  logger.error("Failed to start server", err);
  process.exit(1);
});
