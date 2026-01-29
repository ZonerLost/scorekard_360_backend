"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminBroadcastNotifications = exports.adminSendNotificationToUser = exports.adminGetNotifications = exports.deleteMyNotification = exports.markAllMyNotificationsRead = exports.markMyNotificationRead = exports.getMyUnreadCount = exports.getMyNotifications = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const notification_service_1 = require("./notification.service");
const notification_helpers_1 = require("./notification.helpers");
/* ---------------------------------- User ---------------------------------- */
exports.getMyNotifications = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const unreadOnly = (0, notification_helpers_1.parseBool)(req.query.unreadOnly);
    const typeRaw = req.query.type;
    const type = typeRaw === undefined
        ? undefined
        : (0, notification_helpers_1.isNotificationType)(typeRaw)
            ? typeRaw
            : (() => {
                throw new AppError_1.AppError("Invalid notification type", 400);
            })();
    const data = await notification_service_1.notificationService.listMyNotifications({
        userId: req.user.id,
        page,
        limit,
        unreadOnly,
        type,
    });
    res.json((0, apiResponse_1.successResponse)(data, "Notifications fetched"));
});
exports.getMyUnreadCount = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const data = await notification_service_1.notificationService.getUnreadCount(req.user.id);
    res.json((0, apiResponse_1.successResponse)(data, "Unread count fetched"));
});
exports.markMyNotificationRead = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { id } = req.params;
    if (!mongoose_1.default.isValidObjectId(id)) {
        throw new AppError_1.AppError("Invalid notification id", 400);
    }
    const updated = await notification_service_1.notificationService.markOneRead(req.user.id, id);
    if (!updated) {
        throw new AppError_1.AppError("Notification not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(updated, "Notification marked as read"));
});
exports.markAllMyNotificationsRead = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const data = await notification_service_1.notificationService.markAllRead(req.user.id);
    res.json((0, apiResponse_1.successResponse)(data, "All notifications marked as read"));
});
exports.deleteMyNotification = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { id } = req.params;
    if (!mongoose_1.default.isValidObjectId(id)) {
        throw new AppError_1.AppError("Invalid notification id", 400);
    }
    const data = await notification_service_1.notificationService.deleteOne(req.user.id, id);
    if (!data.deleted) {
        throw new AppError_1.AppError("Notification not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(data, "Notification deleted"));
});
/* ---------------------------------- Admin --------------------------------- */
exports.adminGetNotifications = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const unreadOnly = (0, notification_helpers_1.parseBool)(req.query.unreadOnly);
    const userIdRaw = req.query.userId;
    const userId = typeof userIdRaw === "string" && userIdRaw
        ? userIdRaw
        : userIdRaw === undefined
            ? undefined
            : (() => {
                throw new AppError_1.AppError("Invalid userId", 400);
            })();
    if (userId && !mongoose_1.default.isValidObjectId(userId)) {
        throw new AppError_1.AppError("Invalid userId", 400);
    }
    const typeRaw = req.query.type;
    const type = typeRaw === undefined
        ? undefined
        : (0, notification_helpers_1.isNotificationType)(typeRaw)
            ? typeRaw
            : (() => {
                throw new AppError_1.AppError("Invalid notification type", 400);
            })();
    const data = await notification_service_1.notificationService.adminListNotifications({
        page,
        limit,
        userId,
        type,
        unreadOnly,
    });
    res.json((0, apiResponse_1.successResponse)(data, "Admin notifications fetched"));
});
exports.adminSendNotificationToUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose_1.default.isValidObjectId(userId)) {
        throw new AppError_1.AppError("Invalid userId", 400);
    }
    const body = (req.body ?? {});
    const title = typeof body.title === "string" ? body.title : "";
    const message = typeof body.message === "string" ? body.message : "";
    if (!title || !message) {
        throw new AppError_1.AppError("title and message are required", 400);
    }
    const type = body.type !== undefined
        ? (0, notification_helpers_1.isNotificationType)(body.type)
            ? body.type
            : undefined
        : undefined;
    if (body.type !== undefined && !type) {
        throw new AppError_1.AppError("Invalid notification type", 400);
    }
    const level = body.level !== undefined
        ? (0, notification_helpers_1.isNotificationLevel)(body.level)
            ? body.level
            : undefined
        : undefined;
    if (body.level !== undefined && !level) {
        throw new AppError_1.AppError("Invalid notification level", 400);
    }
    const data = (0, notification_helpers_1.parseOptionalRecord)(body.data);
    const dedupeKey = typeof body.dedupeKey === "string" ? body.dedupeKey : undefined;
    const expiresAt = (0, notification_helpers_1.parseOptionalDate)(body.expiresAt);
    const created = await notification_service_1.notificationService.adminSendToUser(userId, {
        title,
        message,
        type,
        level,
        data,
        dedupeKey,
        expiresAt,
    });
    res.json((0, apiResponse_1.successResponse)(created, "Notification sent"));
});
exports.adminBroadcastNotifications = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const body = (req.body ?? {});
    const title = typeof body.title === "string" ? body.title : "";
    const message = typeof body.message === "string" ? body.message : "";
    if (!title || !message) {
        throw new AppError_1.AppError("title and message are required", 400);
    }
    const type = body.type !== undefined
        ? (0, notification_helpers_1.isNotificationType)(body.type)
            ? body.type
            : undefined
        : undefined;
    if (body.type !== undefined && !type) {
        throw new AppError_1.AppError("Invalid notification type", 400);
    }
    const level = body.level !== undefined
        ? (0, notification_helpers_1.isNotificationLevel)(body.level)
            ? body.level
            : undefined
        : undefined;
    if (body.level !== undefined && !level) {
        throw new AppError_1.AppError("Invalid notification level", 400);
    }
    const data = (0, notification_helpers_1.parseOptionalRecord)(body.data);
    const userIdsRaw = body.userIds;
    const userIds = Array.isArray(userIdsRaw) &&
        userIdsRaw.every((x) => typeof x === "string")
        ? userIdsRaw
        : undefined;
    if (userIds && userIds.some((id) => !mongoose_1.default.isValidObjectId(id))) {
        throw new AppError_1.AppError("Invalid userIds", 400);
    }
    const rolesRaw = body.roles;
    const roles = Array.isArray(rolesRaw) && rolesRaw.every(notification_helpers_1.isUserRole)
        ? rolesRaw
        : undefined;
    if (rolesRaw !== undefined && !roles) {
        throw new AppError_1.AppError("Invalid roles", 400);
    }
    const membershipTiersRaw = body.membershipTiers;
    const membershipTiers = Array.isArray(membershipTiersRaw) &&
        membershipTiersRaw.every(notification_helpers_1.isMembershipTier)
        ? membershipTiersRaw
        : undefined;
    if (membershipTiersRaw !== undefined && !membershipTiers) {
        throw new AppError_1.AppError("Invalid membershipTiers", 400);
    }
    const dedupeKey = typeof body.dedupeKey === "string" ? body.dedupeKey : undefined;
    const expiresAt = (0, notification_helpers_1.parseOptionalDate)(body.expiresAt);
    const result = await notification_service_1.notificationService.adminBroadcast({
        title,
        message,
        type,
        level,
        data,
        userIds,
        roles,
        membershipTiers,
        dedupeKey,
        expiresAt,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Broadcast completed"));
});
