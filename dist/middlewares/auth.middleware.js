"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.requireAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const AppError_1 = require("../utils/AppError");
const requireAuth = (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return next(new AppError_1.AppError("Unauthorized", 401));
    }
    const token = header.split(" ")[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(env_1.env.jwtSecret, token);
        req.user = {
            id: decoded.id,
            role: decoded.role,
            membershipTier: decoded.membershipTier,
        };
        next();
    }
    catch (err) {
        return next(new AppError_1.AppError("Invalid or expired token", 401));
    }
};
exports.requireAuth = requireAuth;
const requireAdmin = (req, _res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return next(new AppError_1.AppError("Forbidden", 403));
    }
    next();
};
exports.requireAdmin = requireAdmin;
