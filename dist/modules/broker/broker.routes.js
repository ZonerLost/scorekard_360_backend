"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.brokerRouter = void 0;
const express_1 = require("express");
const broker_controller_1 = require("./broker.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.brokerRouter = (0, express_1.Router)();
// All broker routes require auth
exports.brokerRouter.use(auth_middleware_1.requireAuth);
// User routes
// POST /api/brokers/apply
exports.brokerRouter.post("/apply", broker_controller_1.applyAsBroker);
// GET /api/brokers/me
exports.brokerRouter.get("/me", broker_controller_1.getMyBrokerProfile);
// GET /api/brokers/me/dashboard
exports.brokerRouter.get("/me/dashboard", broker_controller_1.getMyBrokerDashboard);
// GET /api/brokers/me/referrals?page=1&limit=20
exports.brokerRouter.get("/me/referrals", broker_controller_1.getMyBrokerReferrals);
// Admin routes
// GET /api/brokers/admin?status=approved&page=1&limit=20
exports.brokerRouter.get("/admin", auth_middleware_1.requireAdmin, broker_controller_1.adminListBrokers);
// GET /api/brokers/admin/:id
exports.brokerRouter.get("/admin/:id", auth_middleware_1.requireAdmin, broker_controller_1.adminGetBrokerById);
// PATCH /api/brokers/admin/:id/status
exports.brokerRouter.patch("/admin/:id/status", auth_middleware_1.requireAdmin, broker_controller_1.adminUpdateBrokerStatus);
