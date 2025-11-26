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
const env_1 = require("./config/env");
const routes_1 = require("./routes");
const error_middleware_1 = require("./middlewares/error.middleware");
// Keep your factory if you like it
const createApp = () => {
    const app = (0, express_1.default)();
    // Core middlewares
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin: "*", // adjust later
        credentials: false,
    }));
    app.use((0, morgan_1.default)(env_1.env.nodeEnv === "development" ? "dev" : "combined"));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    // Health check
    app.get("/health", (req, res) => {
        res.json({ status: "ok", uptime: process.uptime() });
    });
    app.get("/", (req, res) => {
        res.send({ message: "Welcome to the API of gfort" });
    });
    // API routes
    app.use("/api", routes_1.router);
    // Error handler (last)
    app.use(error_middleware_1.errorHandler);
    return app;
};
exports.createApp = createApp;
const app = (0, exports.createApp)();
exports.default = app;
