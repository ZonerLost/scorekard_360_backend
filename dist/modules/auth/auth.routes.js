"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_controller_1 = require("./auth.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.authRouter = (0, express_1.Router)();
// PUBLIC
exports.authRouter.post("/register", auth_controller_1.register);
exports.authRouter.post("/login", auth_controller_1.login);
exports.authRouter.post("/forgot-password", auth_controller_1.forgotPassword);
exports.authRouter.post("/reset-password", auth_controller_1.resetPassword);
// PROTECTED
exports.authRouter.post("/change-password", auth_middleware_1.requireAuth, auth_controller_1.changePassword);
exports.authRouter.post("/logout", auth_middleware_1.requireAuth, auth_controller_1.logout);
