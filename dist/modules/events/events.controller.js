"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminGetEventRsvps = exports.adminGetEventById = exports.adminUpdateEvent = exports.adminCreateEvent = exports.adminListEvents = exports.getMyRsvps = exports.rsvpToEvent = exports.getEventDetails = exports.getUpcomingEventsForUser = exports.getPublicUpcomingEvents = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const events_service_1 = require("./events.service");
const notification_service_1 = require("../notifications/notification.service");
// ---------- PUBLIC ----------
// GET /api/events/public/upcoming
exports.getPublicUpcomingEvents = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = req.query.type || undefined;
    const result = await events_service_1.eventsService.listUpcomingEventsForTier(null, // no user tier; include all published events for marketing/preview
    { page, limit, from, to, type, includeAllAccessTiers: true });
    res.json((0, apiResponse_1.successResponse)(result, "Public upcoming events fetched"));
});
// ---------- AUTH USER ----------
// GET /api/events
exports.getUpcomingEventsForUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = req.query.type || undefined;
    const result = await events_service_1.eventsService.listUpcomingEventsForTier(req.user.membershipTier, { page, limit, from, to, type });
    res.json((0, apiResponse_1.successResponse)(result, "Upcoming events fetched"));
});
// GET /api/events/:id
exports.getEventDetails = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const event = await events_service_1.eventsService.getEventByIdForUser(req.params.id, req.user.membershipTier);
    res.json((0, apiResponse_1.successResponse)(event, "Event details fetched"));
});
// POST /api/events/:id/rsvp
exports.rsvpToEvent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const status = req.body.status;
    const remindersEnabled = typeof req.body.remindersEnabled === "boolean"
        ? req.body.remindersEnabled
        : true;
    if (!status || !["going", "interested", "cancelled"].includes(status)) {
        throw new AppError_1.AppError("Invalid RSVP status", 400);
    }
    const rsvp = await events_service_1.eventsService.rsvpToEvent(req.params.id, req.user.id, status, remindersEnabled, req.user.membershipTier);
    res.status(201).json((0, apiResponse_1.successResponse)(rsvp, "RSVP saved"));
    const userId = req.user.id;
    const eventId = req.params.id;
    setImmediate(() => {
        const eventPromise = events_service_1.eventsService.adminGetEventById(eventId);
        const userContext = `event:rsvp:${userId}:${eventId}:${status}`;
        notification_service_1.notificationService.fireAndForget(eventPromise.then((event) => {
            const title = status === "going"
                ? "RSVP confirmed"
                : status === "interested"
                    ? "Marked as interested"
                    : "RSVP canceled";
            const level = status === "going"
                ? "success"
                : status === "interested"
                    ? "info"
                    : "warning";
            const message = status === "cancelled"
                ? `Your RSVP was canceled for ${event.title}.`
                : `Your RSVP is set to "${status}" for ${event.title}.`;
            return notification_service_1.notificationService.notifyUser(userId, {
                type: "event",
                level,
                title,
                message,
                data: { eventId, status, eventTitle: event.title },
                dedupeKey: userContext,
            }, { ignoreDuplicate: true });
        }), userContext);
        if (status === "going") {
            const adminContext = `admin:event:rsvp:${eventId}:${userId}`;
            notification_service_1.notificationService.fireAndForget(eventPromise.then((event) => notification_service_1.notificationService.notifyAdmins({
                type: "event",
                level: "info",
                title: "New event RSVP",
                message: `A user RSVP'd "going" for ${event.title} • userId: ${userId}`,
                data: { userId, eventId, status, eventTitle: event.title },
                dedupeKey: adminContext,
            })), adminContext);
        }
    });
});
// GET /api/events/me/rsvps
exports.getMyRsvps = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const result = await events_service_1.eventsService.getUserRsvps(req.user.id, page, limit);
    res.json((0, apiResponse_1.successResponse)(result, "Your RSVPs fetched"));
});
// ---------- ADMIN ----------
// GET /api/events/admin
exports.adminListEvents = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const type = req.query.type || undefined;
    const accessTier = req.query.accessTier || undefined;
    const isPublished = typeof req.query.isPublished === "string"
        ? req.query.isPublished === "true"
        : undefined;
    const result = await events_service_1.eventsService.adminListEvents(page, limit, {
        from,
        to,
        type,
        accessTier,
        isPublished,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Admin: events fetched"));
});
// POST /api/events/admin
exports.adminCreateEvent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const { title, description, location, isOnline, joinLink, startAt, endAt, type, accessTier, capacity, tags, coverImageUrl, isPublished, } = req.body;
    if (!title || !location || !startAt || !endAt) {
        throw new AppError_1.AppError("title, location, startAt and endAt are required", 400);
    }
    const event = await events_service_1.eventsService.adminCreateEvent({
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
    });
    res.status(201).json((0, apiResponse_1.successResponse)(event, "Event created"));
    const eventId = event._id.toString();
    setImmediate(() => {
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
            type: "event",
            level: "info",
            title: "Event created",
            message: `Event created: ${event.title}`,
            data: { eventId, title: event.title, accessTier: event.accessTier },
            dedupeKey: `admin:event-created:${eventId}`,
        }), `admin:event-created:${eventId}`);
    });
});
// PUT /api/events/admin/:id
exports.adminUpdateEvent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const updates = { ...req.body };
    if (updates.startAt)
        updates.startAt = new Date(updates.startAt);
    if (updates.endAt)
        updates.endAt = new Date(updates.endAt);
    const event = await events_service_1.eventsService.adminUpdateEvent(req.params.id, updates);
    res.json((0, apiResponse_1.successResponse)(event, "Event updated"));
    const eventId = event._id.toString();
    setImmediate(() => {
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
            type: "event",
            level: "info",
            title: "Event updated",
            message: `Event updated: ${event.title}`,
            data: { eventId, title: event.title, accessTier: event.accessTier },
            dedupeKey: `admin:event-updated:${eventId}`,
        }), `admin:event-updated:${eventId}`);
    });
});
// GET /api/events/admin/:id
exports.adminGetEventById = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    // req.params.id is taken from route definition; use _req to avoid TS unused error
    const eventId = _req.params.id;
    const event = await events_service_1.eventsService.adminGetEventById(eventId);
    res.json((0, apiResponse_1.successResponse)(event, "Admin: event fetched"));
});
// GET /api/events/admin/:id/rsvps
exports.adminGetEventRsvps = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const result = await events_service_1.eventsService.adminGetEventRsvps(req.params.id, page, limit);
    res.json((0, apiResponse_1.successResponse)(result, "Admin: event RSVPs fetched"));
});
