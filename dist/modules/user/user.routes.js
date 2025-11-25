"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const user_controller_1 = require("./user.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.userRouter = (0, express_1.Router)();
// All user routes require a logged-in user
exports.userRouter.use(auth_middleware_1.requireAuth);
// Current user endpoints
// GET /api/users/me
exports.userRouter.get("/me", user_controller_1.getMe);
// PUT /api/users/me
exports.userRouter.put("/me", user_controller_1.updateMe);
// Admin-only user management
// GET /api/users
exports.userRouter.get("/", auth_middleware_1.requireAdmin, user_controller_1.listUsers);
// GET /api/users/:id
exports.userRouter.get("/:id", auth_middleware_1.requireAdmin, user_controller_1.getUserById);
// PATCH /api/users/:id/membership
exports.userRouter.patch("/:id/membership", auth_middleware_1.requireAdmin, user_controller_1.updateUserMembership);
