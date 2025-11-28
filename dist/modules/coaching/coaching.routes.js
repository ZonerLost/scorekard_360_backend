"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coachingRouter = void 0;
const express_1 = require("express");
const coaching_controller_1 = require("./coaching.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.coachingRouter = (0, express_1.Router)();
// ---------- PUBLIC ----------
exports.coachingRouter.get("/founders/public", coaching_controller_1.getPublicFounders);
exports.coachingRouter.get("/founders/:slug", coaching_controller_1.getFounderBySlug);
// ---------- AUTH-PROTECTED ----------
exports.coachingRouter.use(auth_middleware_1.requireAuth);
// User-facing content
exports.coachingRouter.get("/content", coaching_controller_1.getCoachingContentForUser);
exports.coachingRouter.get("/content/:id", coaching_controller_1.getCoachingContentDetails);
// User-facing sessions & bookings
exports.coachingRouter.get("/sessions", coaching_controller_1.getCoachingSessionsForUser);
exports.coachingRouter.get("/sessions/:id", coaching_controller_1.getCoachingSessionDetails);
exports.coachingRouter.post("/sessions/:id/book", coaching_controller_1.bookCoachingSession);
exports.coachingRouter.get("/me/bookings", coaching_controller_1.getMyCoachingBookings);
// ---------- ADMIN ----------
exports.coachingRouter.get("/admin/founders", auth_middleware_1.requireAdmin, coaching_controller_1.adminListFounders);
exports.coachingRouter.post("/admin/founders", auth_middleware_1.requireAdmin, coaching_controller_1.adminCreateFounder);
exports.coachingRouter.put("/admin/founders/:id", auth_middleware_1.requireAdmin, coaching_controller_1.adminUpdateFounder);
exports.coachingRouter.get("/admin/content", auth_middleware_1.requireAdmin, coaching_controller_1.adminListContent);
exports.coachingRouter.post("/admin/content", auth_middleware_1.requireAdmin, coaching_controller_1.adminCreateContent);
exports.coachingRouter.put("/admin/content/:id", auth_middleware_1.requireAdmin, coaching_controller_1.adminUpdateContent);
exports.coachingRouter.get("/admin/sessions", auth_middleware_1.requireAdmin, coaching_controller_1.adminListSessions);
exports.coachingRouter.post("/admin/sessions", auth_middleware_1.requireAdmin, coaching_controller_1.adminCreateSession);
exports.coachingRouter.put("/admin/sessions/:id", auth_middleware_1.requireAdmin, coaching_controller_1.adminUpdateSession);
