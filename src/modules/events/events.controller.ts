import { Response, Request } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { eventsService } from "./events.service";
import type { EventType, EventAccessTier, RSVPStatus } from "./events.types";
import { AuthRequest } from "../../middlewares/auth.middleware";
import type { MembershipTier } from "../user/user.model";
import { notificationService } from "../notifications/notification.service";
import { buildS3Key, uploadBufferToS3 } from "../../utils/s3.utils";
import { compressImage } from "../../utils/media.utils";
import { singleParam } from "../../utils/express.utils";

const parseBool = (v: unknown): boolean | undefined => {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    if (v.toLowerCase() === "true") return true;
    if (v.toLowerCase() === "false") return false;
  }
  return undefined;
};

const parseNum = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
};

const parseStringArray = (v: unknown): string[] | undefined => {
  if (Array.isArray(v)) return v.map((x) => String(x)).filter(Boolean);
  if (typeof v !== "string") return undefined;

  const trimmed = v.trim();
  if (!trimmed) return undefined;

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed.map((x) => String(x)).filter(Boolean);
    }
  } catch {
    // ignore
  }

  return trimmed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
};

// ---------- PUBLIC ----------

// GET /api/events/public/upcoming
export const getPublicUpcomingEvents = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = (req.query.type as EventType) || undefined;

    const result = await eventsService.listUpcomingEventsForTier(
      null, // no user tier; include all published events for marketing/preview
      { page, limit, from, to, type, includeAllAccessTiers: true }
    );

    res.json(successResponse(result, "Public upcoming events fetched"));
  }
);

// ---------- AUTH USER ----------

// GET /api/events
export const getUpcomingEventsForUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = (req.query.type as EventType) || undefined;

    const result = await eventsService.listUpcomingEventsForTier(
      req.user.membershipTier,
      { page, limit, from, to, type }
    );

    res.json(successResponse(result, "Upcoming events fetched"));
  }
);
// GET /api/events/:id
export const getEventDetails = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const eventId = singleParam(req.params.id);
    const event = await eventsService.getEventByIdForUser(
      eventId,
      req.user.membershipTier as MembershipTier
    );

    res.json(successResponse(event, "Event details fetched"));
  }
);

// POST /api/events/:id/rsvp
export const rsvpToEvent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const eventId = singleParam(req.params.id);
    const status = req.body.status as RSVPStatus | undefined;
    const remindersEnabled =
      typeof req.body.remindersEnabled === "boolean"
        ? req.body.remindersEnabled
        : true;

    if (!status || !["going", "interested", "cancelled"].includes(status)) {
      throw new AppError("Invalid RSVP status", 400);
    }

    const rsvp = await eventsService.rsvpToEvent(
      eventId,
      req.user.id,
      status,
      remindersEnabled,
      req.user.membershipTier as MembershipTier
    );

    res.status(201).json(successResponse(rsvp, "RSVP saved"));

    const userId = req.user.id;
    setImmediate(() => {
      const eventPromise = eventsService.adminGetEventById(eventId);

      const userContext = `event:rsvp:${userId}:${eventId}:${status}`;
      notificationService.fireAndForget(
        eventPromise.then((event) => {
          const title =
            status === "going"
              ? "RSVP confirmed"
              : status === "interested"
                ? "Marked as interested"
                : "RSVP canceled";

          const level =
            status === "going"
              ? "success"
              : status === "interested"
                ? "info"
                : "warning";

          const message =
            status === "cancelled"
              ? `Your RSVP was canceled for ${event.title}.`
              : `Your RSVP is set to "${status}" for ${event.title}.`;

          return notificationService.notifyUser(
            userId,
            {
              type: "event",
              level,
              title,
              message,
              data: { eventId, status, eventTitle: event.title },
              dedupeKey: userContext,
            },
            { ignoreDuplicate: true }
          );
        }),
        userContext
      );

      if (status === "going") {
        const adminContext = `admin:event:rsvp:${eventId}:${userId}`;
        notificationService.fireAndForget(
          eventPromise.then((event) =>
            notificationService.notifyAdmins({
              type: "event",
              level: "info",
              title: "New event RSVP",
              message: `A user RSVP'd "going" for ${event.title} • userId: ${userId}`,
              data: { userId, eventId, status, eventTitle: event.title },
              dedupeKey: adminContext,
            })
          ),
          adminContext
        );
      }
    });
  }
);

// GET /api/events/me/rsvps
export const getMyRsvps = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await eventsService.getUserRsvps(req.user.id, page, limit);

    res.json(successResponse(result, "Your RSVPs fetched"));
  }
);

// ---------- ADMIN ----------

// GET /api/events/admin
export const adminListEvents = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = (req.query.type as EventType) || undefined;
    const accessTier = (req.query.accessTier as EventAccessTier) || undefined;
    const isPublished =
      typeof req.query.isPublished === "string"
        ? req.query.isPublished === "true"
        : undefined;

    const result = await eventsService.adminListEvents(page, limit, {
      from,
      to,
      type,
      accessTier,
      isPublished,
    });

    res.json(successResponse(result, "Admin: events fetched"));
  }
);

// POST /api/events/admin
export const adminCreateEvent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const body = req.body as {
      title: string;
      description?: string;
      location: string;
      isOnline?: boolean | string;
      joinLink?: string;
      startAt: string;
      endAt: string;
      type?: EventType;
      accessTier?: EventAccessTier;
      capacity?: number | string;
      tags?: string[] | string;
      coverImageUrl?: string;
      coverImageKey?: string;
      isPublished?: boolean;
    };

    const title = body.title;
    const description = body.description;
    const location = body.location;
    const isOnline = parseBool(body.isOnline) ?? false;
    const joinLink = body.joinLink;
    const startAt = body.startAt;
    const endAt = body.endAt;
    const type = body.type;
    const accessTier = body.accessTier;
    const capacity = parseNum(body.capacity);
    const tags = parseStringArray(body.tags);
    let coverImageUrl = body.coverImageUrl;
    let coverImageKey = body.coverImageKey;
    const isPublished = parseBool(body.isPublished);

    if (!title || !location || !startAt || !endAt) {
      throw new AppError(
        "title, location, startAt and endAt are required",
        400
      );
    }

    const file = req.file;
    if (file) {
      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

      const key = buildS3Key({
        folder: "events/covers",
        originalName: originalWithWebp,
        userId: req.user.id,
      });

      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });

      coverImageUrl = uploaded.url;
      coverImageKey = uploaded.key;
    }

    const event = await eventsService.adminCreateEvent({
      title,
      description,
      location,
      isOnline,
      joinLink,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      type,
      accessTier,
      capacity,
      tags,
      coverImageUrl,
      coverImageKey,
      isPublished,
      createdBy: req.user.id,
    } as any);

    res.status(201).json(successResponse(event, "Event created"));

    const eventId = event._id.toString();
    setImmediate(() => {
      notificationService.fireAndForget(
        notificationService.notifyAdmins({
          type: "event",
          level: "info",
          title: "Event created",
          message: `Event created: ${event.title}`,
          data: { eventId, title: event.title, accessTier: event.accessTier },
          dedupeKey: `admin:event-created:${eventId}`,
        }),
        `admin:event-created:${eventId}`
      );
    });
  }
);

// PUT /api/events/admin/:id
export const adminUpdateEvent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const updates: any = { ...req.body };
    const eventParamId = singleParam(req.params.id);

    if (updates.startAt) updates.startAt = new Date(updates.startAt);
    if (updates.endAt) updates.endAt = new Date(updates.endAt);
    if (updates.isOnline !== undefined) updates.isOnline = parseBool(updates.isOnline);
    if (updates.isPublished !== undefined)
      updates.isPublished = parseBool(updates.isPublished);
    if (updates.capacity !== undefined) updates.capacity = parseNum(updates.capacity);
    if (updates.tags !== undefined) updates.tags = parseStringArray(updates.tags);

    const file = req.file;
    if (file) {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

      const key = buildS3Key({
        folder: "events/covers",
        originalName: originalWithWebp,
        userId: req.user.id,
        entityId: eventParamId,
      });

      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });

      updates.coverImageUrl = uploaded.url;
      updates.coverImageKey = uploaded.key;
    }

    const event = await eventsService.adminUpdateEvent(eventParamId, updates);
    res.json(successResponse(event, "Event updated"));

    const eventId = event._id.toString();
    setImmediate(() => {
      notificationService.fireAndForget(
        notificationService.notifyAdmins({
          type: "event",
          level: "info",
          title: "Event updated",
          message: `Event updated: ${event.title}`,
          data: { eventId, title: event.title, accessTier: event.accessTier },
          dedupeKey: `admin:event-updated:${eventId}`,
        }),
        `admin:event-updated:${eventId}`
      );
    });
  }
);

export const adminDeleteEvent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const eventId = singleParam(req.params.id);
    const result = await eventsService.adminDeleteEvent(eventId);
    res.json(successResponse(result, "Event deleted"));
  }
);

// GET /api/events/admin/:id
export const adminGetEventById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const eventId = singleParam(req.params.id);
    const event = await eventsService.adminGetEventById(eventId);
    res.json(successResponse(event, "Admin: event fetched"));
  }
);

// GET /api/events/admin/:id/rsvps
export const adminGetEventRsvps = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const eventId = singleParam(req.params.id);

    const result = await eventsService.adminGetEventRsvps(
      eventId,
      page,
      limit
    );

    res.json(successResponse(result, "Admin: event RSVPs fetched"));
  }
);
