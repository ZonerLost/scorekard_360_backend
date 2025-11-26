"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventsRouter = void 0;
const express_1 = require("express");
const events_controller_1 = require("./events.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.eventsRouter = (0, express_1.Router)();
// ---------- PUBLIC ROUTES ----------
exports.eventsRouter.get("/public/upcoming", events_controller_1.getPublicUpcomingEvents);
// ---------- AUTH ROUTES ----------
exports.eventsRouter.use(auth_middleware_1.requireAuth);
// GET /api/events
exports.eventsRouter.get("/", events_controller_1.getUpcomingEventsForUser);
// GET /api/events/me/rsvps
exports.eventsRouter.get("/me/rsvps", events_controller_1.getMyRsvps);
// ADMIN routes – keep BEFORE "/:id" to avoid conflicts
// GET /api/events/admin
exports.eventsRouter.get("/admin", auth_middleware_1.requireAdmin, events_controller_1.adminListEvents);
// POST /api/events/admin
exports.eventsRouter.post("/admin", auth_middleware_1.requireAdmin, events_controller_1.adminCreateEvent);
// GET /api/events/admin/:id
exports.eventsRouter.get("/admin/:id", auth_middleware_1.requireAdmin, events_controller_1.adminGetEventById);
// PUT /api/events/admin/:id
exports.eventsRouter.put("/admin/:id", auth_middleware_1.requireAdmin, events_controller_1.adminUpdateEvent);
// GET /api/events/admin/:id/rsvps
exports.eventsRouter.get("/admin/:id/rsvps", auth_middleware_1.requireAdmin, events_controller_1.adminGetEventRsvps);
// GET /api/events/:id
exports.eventsRouter.get("/:id", events_controller_1.getEventDetails);
// POST /api/events/:id/rsvp
exports.eventsRouter.post("/:id/rsvp", events_controller_1.rsvpToEvent);
