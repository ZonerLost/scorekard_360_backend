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
exports.userRouter.get("/me", user_controller_1.getMe);
exports.userRouter.put("/me", user_controller_1.updateMe);
exports.userRouter.put("/me/settings", user_controller_1.updateMySettings);
exports.userRouter.get("/me/linked-accounts", user_controller_1.getMyLinkedAccounts);
exports.userRouter.post("/me/linked-accounts", user_controller_1.linkMyAccount);
exports.userRouter.delete("/me/linked-accounts/:provider", user_controller_1.unlinkMyAccount);
exports.userRouter.post("/me/deactivate", user_controller_1.deactivateMe);
// Admin-only user management
exports.userRouter.get("/", auth_middleware_1.requireAdmin, user_controller_1.listUsers);
exports.userRouter.get("/:id", auth_middleware_1.requireAdmin, user_controller_1.getUserById);
exports.userRouter.patch("/:id/membership", auth_middleware_1.requireAdmin, user_controller_1.updateUserMembership);
