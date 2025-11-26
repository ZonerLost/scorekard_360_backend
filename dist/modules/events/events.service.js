"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventsService = void 0;
const events_model_1 = require("./events.model");
const AppError_1 = require("../../utils/AppError");
const events_types_1 = require("./events.types");
exports.eventsService = {
    // ---------- PUBLIC / AUTH SHARED ----------
    async listUpcomingEventsForTier(userTier, filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const query = {
            isPublished: true,
        };
        // optional: only future events
        if (filters.from || filters.to) {
            query.startAt = {};
            if (filters.from)
                query.startAt.$gte = filters.from;
            if (filters.to)
                query.startAt.$lte = filters.to;
        }
        if (filters.type) {
            query.type = filters.type;
        }
        // 🟢 Filter by membership tier
        if (!userTier) {
            // not logged in – only free
            query.accessTier = "free";
        }
        else {
            const tiers = userTier === "vip"
                ? ["free", "paid", "vip"]
                : userTier === "paid"
                    ? ["free", "paid"]
                    : ["free"];
            query.accessTier = { $in: tiers };
        }
        const [items, total] = await Promise.all([
            events_model_1.Event.find(query)
                .sort({ startAt: 1 })
                .skip((page - 1) * limit)
                .limit(limit),
            events_model_1.Event.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async getEventByIdForUser(eventId, userTier) {
        const event = await events_model_1.Event.findById(eventId);
        if (!event || !event.isPublished) {
            throw new AppError_1.AppError("Event not found", 404);
        }
        if (!(0, events_types_1.canAccessTier)(userTier, event.accessTier)) {
            throw new AppError_1.AppError("Your membership tier cannot access this event", 403);
        }
        return event;
    },
    async rsvpToEvent(eventId, userId, status, remindersEnabled, userTier) {
        const event = await events_model_1.Event.findById(eventId);
        if (!event || !event.isPublished) {
            throw new AppError_1.AppError("Event not found", 404);
        }
        if (!(0, events_types_1.canAccessTier)(userTier, event.accessTier)) {
            throw new AppError_1.AppError("Your membership tier cannot access this event", 403);
        }
        // Optional: enforce capacity
        if (event.capacity) {
            const goingCount = await events_model_1.EventRsvp.countDocuments({
                event: event._id,
                status: "going",
            });
            if (status === "going" && goingCount >= event.capacity) {
                throw new AppError_1.AppError("Event is at full capacity", 400);
            }
        }
        const rsvp = await events_model_1.EventRsvp.findOneAndUpdate({ event: event._id, user: userId }, {
            status,
            remindersEnabled,
        }, { new: true, upsert: true, runValidators: true });
        return rsvp;
    },
    async getUserRsvps(userId, page = 1, limit = 20) {
        const [items, total] = await Promise.all([
            events_model_1.EventRsvp.find({ user: userId })
                .populate("event")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            events_model_1.EventRsvp.countDocuments({ user: userId }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    // ---------- ADMIN SIDE ----------
    async adminCreateEvent(payload) {
        if (payload.endAt <= payload.startAt) {
            throw new AppError_1.AppError("endAt must be after startAt", 400);
        }
        const event = await events_model_1.Event.create({
            title: payload.title,
            description: payload.description,
            location: payload.location,
            isOnline: payload.isOnline ?? false,
            joinLink: payload.joinLink,
            startAt: payload.startAt,
            endAt: payload.endAt,
            type: payload.type ?? "other",
            accessTier: payload.accessTier ?? "free",
            capacity: payload.capacity,
            createdBy: payload.createdBy,
            tags: payload.tags ?? [],
            coverImageUrl: payload.coverImageUrl,
            isPublished: payload.isPublished ?? true,
        });
        return event;
    },
    async adminUpdateEvent(eventId, updates) {
        if (updates.startAt && updates.endAt && updates.endAt <= updates.startAt) {
            throw new AppError_1.AppError("endAt must be after startAt", 400);
        }
        const event = await events_model_1.Event.findByIdAndUpdate(eventId, updates, {
            new: true,
            runValidators: true,
        });
        if (!event) {
            throw new AppError_1.AppError("Event not found", 404);
        }
        return event;
    },
    async adminListEvents(page = 1, limit = 20, filters) {
        const query = {};
        if (filters.from || filters.to) {
            query.startAt = {};
            if (filters.from)
                query.startAt.$gte = filters.from;
            if (filters.to)
                query.startAt.$lte = filters.to;
        }
        if (filters.type)
            query.type = filters.type;
        if (filters.accessTier)
            query.accessTier = filters.accessTier;
        if (typeof filters.isPublished === "boolean")
            query.isPublished = filters.isPublished;
        const [items, total] = await Promise.all([
            events_model_1.Event.find(query)
                .sort({ startAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            events_model_1.Event.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async adminGetEventById(eventId) {
        const event = await events_model_1.Event.findById(eventId);
        if (!event) {
            throw new AppError_1.AppError("Event not found", 404);
        }
        return event;
    },
    async adminGetEventRsvps(eventId, page = 1, limit = 50) {
        const [items, total] = await Promise.all([
            events_model_1.EventRsvp.find({ event: eventId })
                .populate("user", "fullName email membershipTier")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            events_model_1.EventRsvp.countDocuments({ event: eventId }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
};
