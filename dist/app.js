"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const env_1 = require("./config/env");
const routes_1 = require("./routes");
const billing_routes_1 = require("./routes/billing.routes");
const error_middleware_1 = require("./middlewares/error.middleware");
const stripeWebhook_controller_1 = require("./modules/membership/stripeWebhook.controller");
const createApp = () => {
    const app = (0, express_1.default)();
    const viewsDirCandidates = [
        path_1.default.join(__dirname, "views"),
        path_1.default.join(process.cwd(), "src", "views"),
    ];
    const viewsDir = viewsDirCandidates.find((p) => fs_1.default.existsSync(p)) ?? viewsDirCandidates[0];
    app.set("view engine", "ejs");
    app.set("views", viewsDir);
    const publicDirCandidates = [
        path_1.default.join(__dirname, "public"),
        path_1.default.join(process.cwd(), "src", "public"),
    ];
    const publicDir = publicDirCandidates.find((p) => fs_1.default.existsSync(p));
    if (publicDir) {
        app.use("/public", express_1.default.static(publicDir));
    }
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin: "*",
        credentials: false,
    }));
    app.use((0, morgan_1.default)(env_1.env.nodeEnv === "development" ? "dev" : "combined"));
    app.post("/api/webhooks/stripe", express_1.default.raw({ type: "application/json" }), stripeWebhook_controller_1.stripeWebhookHandler);
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    app.get("/health", (req, res) => {
        res.json({ status: "ok", uptime: process.uptime() });
    });
    app.get("/", (req, res) => {
        res.send({ message: "Welcome to the API of gfort" });
    });
    app.use("/", billing_routes_1.billingRouter);
    app.use("/api", routes_1.router);
    app.use(error_middleware_1.errorHandler);
    return app;
};
exports.createApp = createApp;
const app = (0, exports.createApp)();
exports.default = app;
