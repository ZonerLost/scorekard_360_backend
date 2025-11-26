"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.membershipRouter = void 0;
const express_1 = require("express");
const membership_controller_1 = require("./membership.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.membershipRouter = (0, express_1.Router)();
// PUBLIC
// GET /api/memberships/plans
exports.membershipRouter.get("/plans", membership_controller_1.getPlans);
// AUTH
exports.membershipRouter.use(auth_middleware_1.requireAuth);
// GET /api/memberships/me
exports.membershipRouter.get("/me", membership_controller_1.getMyMembership);
// POST /api/memberships/subscribe
exports.membershipRouter.post("/subscribe", membership_controller_1.subscribeToPlan);
// ADMIN
exports.membershipRouter.get("/admin/plans", auth_middleware_1.requireAdmin, membership_controller_1.adminGetPlans);
exports.membershipRouter.post("/admin/plans", auth_middleware_1.requireAdmin, membership_controller_1.adminCreatePlan);
exports.membershipRouter.put("/admin/plans/:id", auth_middleware_1.requireAdmin, membership_controller_1.adminUpdatePlan);
