import { Router } from "express";
import {
  adminBroadcastNotifications,
  adminGetNotifications,
  adminSendNotificationToUser,
  deleteMyNotification,
  getMyNotifications,
  getMyUnreadCount,
  markAllMyNotificationsRead,
  markMyNotificationRead,
} from "./notification.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";

export const notificationsRouter = Router();

// User endpoints
notificationsRouter.use(requireAuth);

notificationsRouter.get("/", getMyNotifications);
notificationsRouter.get("/unread-count", getMyUnreadCount);

notificationsRouter.patch("/read-all", markAllMyNotificationsRead);
notificationsRouter.patch("/:id/read", markMyNotificationRead);

notificationsRouter.delete("/:id", deleteMyNotification);

// Admin endpoints
notificationsRouter.get("/admin/notifications", requireAdmin, adminGetNotifications);
notificationsRouter.post("/admin/users/:userId", requireAdmin, adminSendNotificationToUser);
notificationsRouter.post("/admin/broadcast", requireAdmin, adminBroadcastNotifications);

