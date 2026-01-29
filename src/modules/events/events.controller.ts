import { Response, Request } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { eventsService } from "./events.service";
import type { EventType, EventAccessTier, RSVPStatus } from "./events.types";
import { AuthRequest } from "../../middlewares/auth.middleware";
import type { MembershipTier } from "../user/user.model";
import { notificationService } from "../notifications/notification.service";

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

    const event = await eventsService.getEventByIdForUser(
      req.params.id,
      req.user.membershipTier as MembershipTier
    );

    res.json(successResponse(event, "Event details fetched"));
  }
);

// POST /api/events/:id/rsvp
export const rsvpToEvent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const status = req.body.status as RSVPStatus | undefined;
    const remindersEnabled =
      typeof req.body.remindersEnabled === "boolean"
        ? req.body.remindersEnabled
        : true;

    if (!status || !["going", "interested", "cancelled"].includes(status)) {
      throw new AppError("Invalid RSVP status", 400);
    }

    const rsvp = await eventsService.rsvpToEvent(
      req.params.id,
      req.user.id,
      status,
      remindersEnabled,
      req.user.membershipTier as MembershipTier
    );

    res.status(201).json(successResponse(rsvp, "RSVP saved"));

    const userId = req.user.id;
    const eventId = req.params.id;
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

    const {
      title,
      description,
      location,
      isOnline,
      joinLink,
      startAt,
      endAt,
      type,
      accessTier,
      capacity,
      tags,
      coverImageUrl,
      isPublished,
    } = req.body as {
      title: string;
      description?: string;
      location: string;
      isOnline?: boolean;
      joinLink?: string;
      startAt: string;
      endAt: string;
      type?: EventType;
      accessTier?: EventAccessTier;
      capacity?: number;
      tags?: string[];
      coverImageUrl?: string;
      isPublished?: boolean;
    };

    if (!title || !location || !startAt || !endAt) {
      throw new AppError(
        "title, location, startAt and endAt are required",
        400
      );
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

    if (updates.startAt) updates.startAt = new Date(updates.startAt);
    if (updates.endAt) updates.endAt = new Date(updates.endAt);

    const event = await eventsService.adminUpdateEvent(req.params.id, updates);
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

// GET /api/events/admin/:id
export const adminGetEventById = asyncHandler(
  async (_req: AuthRequest, res: Response) => {
    // req.params.id is taken from route definition; use _req to avoid TS unused error
    const eventId = (_req as any).params.id as string;
    const event = await eventsService.adminGetEventById(eventId);
    res.json(successResponse(event, "Admin: event fetched"));
  }
);

// GET /api/events/admin/:id/rsvps
export const adminGetEventRsvps = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;

    const result = await eventsService.adminGetEventRsvps(
      req.params.id,
      page,
      limit
    );

    res.json(successResponse(result, "Admin: event RSVPs fetched"));
  }
);
