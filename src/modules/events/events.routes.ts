import { Router } from "express";
import {
  getPublicUpcomingEvents,
  getUpcomingEventsForUser,
  getEventDetails,
  rsvpToEvent,
  getMyRsvps,
  adminListEvents,
  adminCreateEvent,
  adminUpdateEvent,
  adminDeleteEvent,
  adminGetEventById,
  adminGetEventRsvps,
} from "./events.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";
import { uploadImageSingle } from "../../middlewares/upload.middleware";

export const eventsRouter = Router();

// ---------- PUBLIC ROUTES ----------
eventsRouter.get("/public/upcoming", getPublicUpcomingEvents);

// ---------- AUTH ROUTES ----------
eventsRouter.use(requireAuth);

// GET /api/events
eventsRouter.get("/", getUpcomingEventsForUser);

// GET /api/events/me/rsvps
eventsRouter.get("/me/rsvps", getMyRsvps);

// ADMIN routes – keep BEFORE "/:id" to avoid conflicts
// GET /api/events/admin
eventsRouter.get("/admin", requireAdmin, adminListEvents);

// POST /api/events/admin
eventsRouter.post("/admin", requireAdmin, uploadImageSingle("coverImage"), adminCreateEvent);

// GET /api/events/admin/:id
eventsRouter.get("/admin/:id", requireAdmin, adminGetEventById);

// PUT /api/events/admin/:id
eventsRouter.put("/admin/:id", requireAdmin, uploadImageSingle("coverImage"), adminUpdateEvent);

// DELETE /api/events/admin/:id
eventsRouter.delete("/admin/:id", requireAdmin, adminDeleteEvent);

// GET /api/events/admin/:id/rsvps
eventsRouter.get("/admin/:id/rsvps", requireAdmin, adminGetEventRsvps);

// GET /api/events/:id
eventsRouter.get("/:id", getEventDetails);

// POST /api/events/:id/rsvp
eventsRouter.post("/:id/rsvp", rsvpToEvent);
