import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import fs from "fs";
import { env } from "./config/env";
import { router } from "./routes";
import { billingRouter } from "./routes/billing.routes";
import { errorHandler } from "./middlewares/error.middleware";
import { stripeWebhookHandler } from "./modules/membership/stripeWebhook.controller";

export const createApp = () => {
  const app = express();

  const viewsDirCandidates = [
    path.join(__dirname, "views"),
    path.join(process.cwd(), "src", "views"),
  ];
  const viewsDir =
    viewsDirCandidates.find((p) => fs.existsSync(p)) ?? viewsDirCandidates[0];

  app.set("view engine", "ejs");
  app.set("views", viewsDir);

  const publicDirCandidates = [
    path.join(__dirname, "public"),
    path.join(process.cwd(), "src", "public"),
  ];
  const publicDir = publicDirCandidates.find((p) => fs.existsSync(p));
  if (publicDir) {
    app.use("/public", express.static(publicDir));
  }

  app.use(helmet());
  app.use(
    cors({
      origin: "*",
      credentials: false,
    }),
  );
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
  app.post(
    "/api/webhooks/stripe",
    express.raw({ type: "application/json" }),
    stripeWebhookHandler,
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  app.get("/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  app.get("/api", (req, res) => {
    res.json({ ok: true });
  });

  app.get("/debug/env", (req, res) => {
    res.json({
      hasMongoUri: Boolean(process.env.MONGO_URI),
      mongoUriLength: process.env.MONGO_URI ? process.env.MONGO_URI.length : 0,
      nodeEnv: process.env.NODE_ENV,
    });
  });

  app.get("/", (req, res) => {
    res.send({ message: "Welcome to the API of gfort" });
  });

  app.use("/", billingRouter);
  app.use("/api", router);
  app.use(errorHandler);

  return app;
};

const app = createApp();
export default app;
