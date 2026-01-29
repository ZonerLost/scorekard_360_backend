"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsRouter = void 0;
const express_1 = require("express");
const notification_controller_1 = require("./notification.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.notificationsRouter = (0, express_1.Router)();
// User endpoints
exports.notificationsRouter.use(auth_middleware_1.requireAuth);
exports.notificationsRouter.get("/", notification_controller_1.getMyNotifications);
exports.notificationsRouter.get("/unread-count", notification_controller_1.getMyUnreadCount);
exports.notificationsRouter.patch("/read-all", notification_controller_1.markAllMyNotificationsRead);
exports.notificationsRouter.patch("/:id/read", notification_controller_1.markMyNotificationRead);
exports.notificationsRouter.delete("/:id", notification_controller_1.deleteMyNotification);
// Admin endpoints
exports.notificationsRouter.get("/admin/notifications", auth_middleware_1.requireAdmin, notification_controller_1.adminGetNotifications);
exports.notificationsRouter.post("/admin/users/:userId", auth_middleware_1.requireAdmin, notification_controller_1.adminSendNotificationToUser);
exports.notificationsRouter.post("/admin/broadcast", auth_middleware_1.requireAdmin, notification_controller_1.adminBroadcastNotifications);
