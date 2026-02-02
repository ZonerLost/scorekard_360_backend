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
  adminDeleteFounder,
  adminListContent,
  adminCreateContent,
  adminUpdateContent,
  adminDeleteContent,
  adminListSessions,
  adminCreateSession,
  adminUpdateSession,
} from "./coaching.controller";
import {
  requireAuth,
  requireAdmin,
} from "../../middlewares/auth.middleware";
import { uploadAnyMedia, uploadImageSingle } from "../../middlewares/upload.middleware";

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
coachingRouter.post(
  "/admin/founders",
  requireAdmin,
  uploadAnyMedia([
    { name: "avatar", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
  ]),
  adminCreateFounder
);
coachingRouter.put(
  "/admin/founders/:id",
  requireAdmin,
  uploadAnyMedia([
    { name: "avatar", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
  ]),
  adminUpdateFounder
);
coachingRouter.delete("/admin/founders/:id", requireAdmin, adminDeleteFounder);

coachingRouter.get("/admin/content", requireAdmin, adminListContent);
coachingRouter.post(
  "/admin/content",
  requireAdmin,
  uploadImageSingle("thumbnail"),
  adminCreateContent
);
coachingRouter.put(
  "/admin/content/:id",
  requireAdmin,
  uploadImageSingle("thumbnail"),
  adminUpdateContent
);
coachingRouter.delete("/admin/content/:id", requireAdmin, adminDeleteContent);

coachingRouter.get("/admin/sessions", requireAdmin, adminListSessions);
coachingRouter.post("/admin/sessions", requireAdmin, adminCreateSession);
coachingRouter.put(
  "/admin/sessions/:id",
  requireAdmin,
  adminUpdateSession
);
