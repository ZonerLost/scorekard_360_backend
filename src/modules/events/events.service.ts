import { Event, EventRsvp, IEvent } from "./events.model";
import { AppError } from "../../utils/AppError";
import type {
  EventFilterOptions,
  EventAccessTier,
  RSVPStatus,
} from "./events.types";
import { canAccessTier, membershipLevelOrder } from "./events.types";
import type { MembershipTier } from "../user/user.model";
import { extractS3KeyFromUrl, fireAndForgetDelete } from "../../utils/s3.utils";

export const eventsService = {
  // ---------- PUBLIC / AUTH SHARED ----------

  async listUpcomingEventsForTier(
    userTier: MembershipTier | null,
    filters: EventFilterOptions
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const query: Record<string, any> = {
      isPublished: true,
    };

    // optional: only future events
    if (filters.from || filters.to) {
      query.startAt = {};
      if (filters.from) query.startAt.$gte = filters.from;
      if (filters.to) query.startAt.$lte = filters.to;
    }

    if (filters.type) {
      query.type = filters.type;
    }

    // 🟢 Filter by membership tier
    if (!userTier) {
      // not logged in – only free
      query.accessTier = "free";
    } else {
      const tiers: MembershipTier[] =
        userTier === "vip"
          ? ["free", "paid", "vip"]
          : userTier === "paid"
            ? ["free", "paid"]
            : ["free"];

      query.accessTier = { $in: tiers };
    }

    const [items, total] = await Promise.all([
      Event.find(query)
        .sort({ startAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Event.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async getEventByIdForUser(eventId: string, userTier: MembershipTier) {
    const event = await Event.findById(eventId);
    if (!event || !event.isPublished) {
      throw new AppError("Event not found", 404);
    }

    if (!canAccessTier(userTier, event.accessTier as EventAccessTier)) {
      throw new AppError("Your membership tier cannot access this event", 403);
    }

    return event;
  },

  async rsvpToEvent(
    eventId: string,
    userId: string,
    status: RSVPStatus,
    remindersEnabled: boolean,
    userTier: MembershipTier
  ) {
    const event = await Event.findById(eventId);
    if (!event || !event.isPublished) {
      throw new AppError("Event not found", 404);
    }

    if (!canAccessTier(userTier, event.accessTier as EventAccessTier)) {
      throw new AppError("Your membership tier cannot access this event", 403);
    }

    // Optional: enforce capacity
    if (event.capacity) {
      const goingCount = await EventRsvp.countDocuments({
        event: event._id,
        status: "going",
      });

      if (status === "going" && goingCount >= event.capacity) {
        throw new AppError("Event is at full capacity", 400);
      }
    }

    const rsvp = await EventRsvp.findOneAndUpdate(
      { event: event._id, user: userId },
      {
        status,
        remindersEnabled,
      },
      { new: true, upsert: true, runValidators: true }
    );

    return rsvp;
  },

  async getUserRsvps(userId: string, page = 1, limit = 20) {
    const [items, total] = await Promise.all([
      EventRsvp.find({ user: userId })
        .populate("event")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      EventRsvp.countDocuments({ user: userId }),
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

  async adminCreateEvent(
    payload: Partial<IEvent> & {
      title: string;
      startAt: Date;
      endAt: Date;
      createdBy: string;
    }
  ) {
    if (payload.endAt <= payload.startAt) {
      throw new AppError("endAt must be after startAt", 400);
    }

    const event = await Event.create({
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
      coverImageKey: payload.coverImageKey,
      isPublished: payload.isPublished ?? true,
    });

    return event;
  },

  async adminUpdateEvent(eventId: string, updates: Partial<IEvent>) {
    if (updates.startAt && updates.endAt && updates.endAt <= updates.startAt) {
      throw new AppError("endAt must be after startAt", 400);
    }

    let oldCoverKeyToDelete: string | null = null;
    if (updates.coverImageUrl !== undefined || updates.coverImageKey !== undefined) {
      const existing = await Event.findById(eventId).select(
        "coverImageUrl coverImageKey"
      );
      if (!existing) {
        throw new AppError("Event not found", 404);
      }

      const oldKey =
        existing.coverImageKey ||
        extractS3KeyFromUrl(existing.coverImageUrl || "");
      const newKey = updates.coverImageKey ?? existing.coverImageKey ?? null;

      const urlChanged =
        updates.coverImageUrl !== undefined &&
        updates.coverImageUrl !== existing.coverImageUrl;
      const keyChanged =
        updates.coverImageKey !== undefined &&
        updates.coverImageKey !== existing.coverImageKey;

      if (oldKey && (urlChanged || keyChanged) && newKey !== oldKey) {
        oldCoverKeyToDelete = oldKey;
      }
    }

    const event = await Event.findByIdAndUpdate(eventId, updates, {
      new: true,
      runValidators: true,
    });

    if (!event) {
      throw new AppError("Event not found", 404);
    }

    if (oldCoverKeyToDelete) {
      fireAndForgetDelete([oldCoverKeyToDelete]);
    }

    return event;
  },

  async adminDeleteEvent(eventId: string) {
    const existing = await Event.findById(eventId).select(
      "coverImageUrl coverImageKey"
    );
    if (!existing) {
      throw new AppError("Event not found", 404);
    }

    const key =
      existing.coverImageKey || extractS3KeyFromUrl(existing.coverImageUrl || "");

    await Event.findByIdAndDelete(eventId);

    if (key) {
      fireAndForgetDelete([key]);
    }

    return { deleted: true };
  },

  async adminListEvents(
    page = 1,
    limit = 20,
    filters: EventFilterOptions & {
      accessTier?: EventAccessTier;
      isPublished?: boolean;
    }
  ) {
    const query: Record<string, unknown> = {};

    if (filters.from || filters.to) {
      query.startAt = {};
      if (filters.from) (query.startAt as any).$gte = filters.from;
      if (filters.to) (query.startAt as any).$lte = filters.to;
    }

    if (filters.type) query.type = filters.type;
    if (filters.accessTier) query.accessTier = filters.accessTier;
    if (typeof filters.isPublished === "boolean")
      query.isPublished = filters.isPublished;

    const [items, total] = await Promise.all([
      Event.find(query)
        .sort({ startAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Event.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminGetEventById(eventId: string) {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new AppError("Event not found", 404);
    }
    return event;
  },

  async adminGetEventRsvps(eventId: string, page = 1, limit = 50) {
    const [items, total] = await Promise.all([
      EventRsvp.find({ event: eventId })
        .populate("user", "fullName email membershipTier")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      EventRsvp.countDocuments({ event: eventId }),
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
