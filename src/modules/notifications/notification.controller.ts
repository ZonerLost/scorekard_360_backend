import mongoose from "mongoose";
import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { notificationService } from "./notification.service";
import { singleParam } from "../../utils/express.utils";
import type {
  AdminBroadcastInput,
  CreateNotificationInput,
} from "./notification.types";
import {
  isMembershipTier,
  isNotificationLevel,
  isNotificationType,
  isUserRole,
  parseBool,
  parseOptionalDate,
  parseOptionalRecord,
} from "./notification.helpers";

/* ---------------------------------- User ---------------------------------- */

export const getMyNotifications = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const unreadOnly = parseBool(req.query.unreadOnly);

    const typeRaw = req.query.type;
    const type =
      typeRaw === undefined
        ? undefined
        : isNotificationType(typeRaw)
          ? typeRaw
          : (() => {
              throw new AppError("Invalid notification type", 400);
            })();

    const data = await notificationService.listMyNotifications({
      userId: req.user.id,
      page,
      limit,
      unreadOnly,
      type,
    });

    res.json(successResponse(data, "Notifications fetched"));
  },
);

export const getMyUnreadCount = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const data = await notificationService.getUnreadCount(req.user.id);
    res.json(successResponse(data, "Unread count fetched"));
  },
);

export const markMyNotificationRead = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const id = singleParam(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Invalid notification id", 400);
    }

    const updated = await notificationService.markOneRead(req.user.id, id);
    if (!updated) {
      throw new AppError("Notification not found", 404);
    }

    res.json(successResponse(updated, "Notification marked as read"));
  },
);

export const markAllMyNotificationsRead = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const data = await notificationService.markAllRead(req.user.id);
    res.json(successResponse(data, "All notifications marked as read"));
  },
);

export const deleteMyNotification = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const id = singleParam(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Invalid notification id", 400);
    }

    const data = await notificationService.deleteOne(req.user.id, id);
    if (!data.deleted) {
      throw new AppError("Notification not found", 404);
    }

    res.json(successResponse(data, "Notification deleted"));
  },
);

/* ---------------------------------- Admin --------------------------------- */

export const adminGetNotifications = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const unreadOnly = parseBool(req.query.unreadOnly);

    const userIdRaw = req.query.userId;
    const userId =
      typeof userIdRaw === "string" && userIdRaw
        ? userIdRaw
        : userIdRaw === undefined
          ? undefined
          : (() => {
              throw new AppError("Invalid userId", 400);
            })();

    if (userId && !mongoose.isValidObjectId(userId)) {
      throw new AppError("Invalid userId", 400);
    }

    const typeRaw = req.query.type;
    const type =
      typeRaw === undefined
        ? undefined
        : isNotificationType(typeRaw)
          ? typeRaw
          : (() => {
              throw new AppError("Invalid notification type", 400);
            })();

    const data = await notificationService.adminListNotifications({
      page,
      limit,
      userId,
      type,
      unreadOnly,
    });

    res.json(successResponse(data, "Admin notifications fetched"));
  },
);

export const adminSendNotificationToUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = singleParam(req.params.userId);

    if (!mongoose.isValidObjectId(userId)) {
      throw new AppError("Invalid userId", 400);
    }

    const body = (req.body ?? {}) as Partial<CreateNotificationInput> &
      Record<string, unknown>;

    const title = typeof body.title === "string" ? body.title : "";
    const message = typeof body.message === "string" ? body.message : "";
    if (!title || !message) {
      throw new AppError("title and message are required", 400);
    }

    const type =
      body.type !== undefined
        ? isNotificationType(body.type)
          ? body.type
          : undefined
        : undefined;
    if (body.type !== undefined && !type) {
      throw new AppError("Invalid notification type", 400);
    }

    const level =
      body.level !== undefined
        ? isNotificationLevel(body.level)
          ? body.level
          : undefined
        : undefined;
    if (body.level !== undefined && !level) {
      throw new AppError("Invalid notification level", 400);
    }

    const data = parseOptionalRecord(body.data);
    const dedupeKey =
      typeof body.dedupeKey === "string" ? body.dedupeKey : undefined;
    const expiresAt = parseOptionalDate(body.expiresAt);

    const created = await notificationService.adminSendToUser(userId, {
      title,
      message,
      type,
      level,
      data,
      dedupeKey,
      expiresAt,
    });

    res.json(successResponse(created, "Notification sent"));
  },
);

export const adminBroadcastNotifications = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const body = (req.body ?? {}) as Partial<AdminBroadcastInput> &
      Record<string, unknown>;

    const title = typeof body.title === "string" ? body.title : "";
    const message = typeof body.message === "string" ? body.message : "";
    if (!title || !message) {
      throw new AppError("title and message are required", 400);
    }

    const type =
      body.type !== undefined
        ? isNotificationType(body.type)
          ? body.type
          : undefined
        : undefined;
    if (body.type !== undefined && !type) {
      throw new AppError("Invalid notification type", 400);
    }

    const level =
      body.level !== undefined
        ? isNotificationLevel(body.level)
          ? body.level
          : undefined
        : undefined;
    if (body.level !== undefined && !level) {
      throw new AppError("Invalid notification level", 400);
    }

    const data = parseOptionalRecord(body.data);

    const userIdsRaw = body.userIds;
    const userIds =
      Array.isArray(userIdsRaw) &&
      userIdsRaw.every((x) => typeof x === "string")
        ? userIdsRaw
        : undefined;
    if (userIds && userIds.some((id) => !mongoose.isValidObjectId(id))) {
      throw new AppError("Invalid userIds", 400);
    }

    const rolesRaw = body.roles;
    const roles =
      Array.isArray(rolesRaw) && rolesRaw.every(isUserRole)
        ? rolesRaw
        : undefined;
    if (rolesRaw !== undefined && !roles) {
      throw new AppError("Invalid roles", 400);
    }

    const membershipTiersRaw = body.membershipTiers;
    const membershipTiers =
      Array.isArray(membershipTiersRaw) &&
      membershipTiersRaw.every(isMembershipTier)
        ? membershipTiersRaw
        : undefined;
    if (membershipTiersRaw !== undefined && !membershipTiers) {
      throw new AppError("Invalid membershipTiers", 400);
    }

    const dedupeKey =
      typeof body.dedupeKey === "string" ? body.dedupeKey : undefined;
    const expiresAt = parseOptionalDate(body.expiresAt);

    const result = await notificationService.adminBroadcast({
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

    res.json(successResponse(result, "Broadcast completed"));
  },
);
