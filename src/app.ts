import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { router } from "./routes";
import { errorHandler } from "./middlewares/error.middleware";

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: "*",
      credentials: false,
    })
  );
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  app.get("/", (req, res) => {
    res.send({ message: "Welcome to the API of gfort" });
  });

  app.use("/api", router);
  app.use(errorHandler);

  return app;
};

const app = createApp();
export default app;
