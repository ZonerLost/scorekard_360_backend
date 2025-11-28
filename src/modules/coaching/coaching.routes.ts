import { Router } from "express";
import {
  getPublicFounders,
  getFounderBySlug,
  getCoachingContentForUser,
  getCoachingContentDetails,
  getCoachingSessionsForUser,
  getCoachingSessionDetails,
  bookCoachingSession,
  getMyCoachingBookings,
  adminListFounders,
  adminCreateFounder,
  adminUpdateFounder,
  adminListContent,
  adminCreateContent,
  adminUpdateContent,
  adminListSessions,
  adminCreateSession,
  adminUpdateSession,
} from "./coaching.controller";
import {
  requireAuth,
  requireAdmin,
} from "../../middlewares/auth.middleware";

export const coachingRouter = Router();

// ---------- PUBLIC ----------
coachingRouter.get("/founders/public", getPublicFounders);
coachingRouter.get("/founders/:slug", getFounderBySlug);

// ---------- AUTH-PROTECTED ----------
coachingRouter.use(requireAuth);

// User-facing content
coachingRouter.get("/content", getCoachingContentForUser);
coachingRouter.get("/content/:id", getCoachingContentDetails);

// User-facing sessions & bookings
coachingRouter.get("/sessions", getCoachingSessionsForUser);
coachingRouter.get("/sessions/:id", getCoachingSessionDetails);
coachingRouter.post("/sessions/:id/book", bookCoachingSession);
coachingRouter.get("/me/bookings", getMyCoachingBookings);

// ---------- ADMIN ----------
coachingRouter.get("/admin/founders", requireAdmin, adminListFounders);
coachingRouter.post("/admin/founders", requireAdmin, adminCreateFounder);
coachingRouter.put(
  "/admin/founders/:id",
  requireAdmin,
  adminUpdateFounder
);

coachingRouter.get("/admin/content", requireAdmin, adminListContent);
coachingRouter.post("/admin/content", requireAdmin, adminCreateContent);
coachingRouter.put(
  "/admin/content/:id",
  requireAdmin,
  adminUpdateContent
);

coachingRouter.get("/admin/sessions", requireAdmin, adminListSessions);
coachingRouter.post("/admin/sessions", requireAdmin, adminCreateSession);
coachingRouter.put(
  "/admin/sessions/:id",
  requireAdmin,
  adminUpdateSession
);
