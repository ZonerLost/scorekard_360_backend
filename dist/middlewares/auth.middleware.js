"use strict";
// import { NextFunction, Request, Response } from "express";
// import jwt from "jsonwebtoken";
// import { env } from "../config/env";
// import { AppError } from "../utils/AppError";
// import type { UserRole, MembershipTier } from "../modules/user/user.model";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.requireAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const AppError_1 = require("../utils/AppError");
const user_model_1 = require("../modules/user/user.model");
const requireAuth = async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next(new AppError_1.AppError("Unauthorized", 401));
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        // 🟢 Always fetch fresh user from DB
        const user = await user_model_1.User.findById(decoded.id).select("role membershipTier");
        if (!user) {
            return next(new AppError_1.AppError("Unauthorized", 401));
        }
        req.user = {
            id: user._id.toString(),
            role: user.role,
            membershipTier: user.membershipTier,
        };
        // optional debug log:
        // console.log("AUTH USER", req.user);
        next();
    }
    catch (err) {
        console.error("JWT verify error:", err);
        next(new AppError_1.AppError("Unauthorized", 401));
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
