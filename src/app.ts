import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { router } from "./routes";
import { errorHandler } from "./middlewares/error.middleware";

// Keep your factory if you like it
export const createApp = () => {
  const app = express();

  // Core middlewares
  app.use(helmet());
  app.use(
    cors({
      origin: "*", // adjust later
      credentials: false,
    })
  );
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check
  app.get("/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  app.get("/", (req, res) => {
    res.send({ message: "Welcome to the API of gfort" });
  });

  // API routes
  app.use("/api", router);

  // Error handler (last)
  app.use(errorHandler);

  return app;
};

// ✅ This is what the platform wants:
const app = createApp();
export default app; // <- default export is now an Express server
