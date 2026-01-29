"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coachingService = void 0;
const coaching_model_1 = require("./coaching.model");
const coaching_types_1 = require("./coaching.types");
const AppError_1 = require("../../utils/AppError");
const mongoose_1 = require("mongoose");
const founderPublicFields = "name slug title industry bio expertise avatarUrl heroImageUrl socials isActive email";
exports.coachingService = {
    // ---------- FOUNDERS (PUBLIC + ADMIN) ----------
    async listActiveFounders() {
        return coaching_model_1.Founder.find({ isActive: true }).sort({ createdAt: 1 });
    },
    async getFounderBySlug(slug) {
        const founder = await coaching_model_1.Founder.findOne({ slug, isActive: true });
        if (!founder) {
            throw new AppError_1.AppError("Founder not found", 404);
        }
        return founder;
    },
    async adminListFounders() {
        return coaching_model_1.Founder.find().sort({ createdAt: 1 });
    },
    async adminCreateFounder(payload) {
        if (!payload.name || !payload.slug || !payload.bio) {
            throw new AppError_1.AppError("name, slug and bio are required", 400);
        }
        const exists = await coaching_model_1.Founder.findOne({ slug: payload.slug.toLowerCase() });
        if (exists) {
            throw new AppError_1.AppError("Slug already in use", 400);
        }
        const founder = await coaching_model_1.Founder.create({
            name: payload.name,
            slug: payload.slug.toLowerCase(),
            title: payload.title,
            industry: payload.industry,
            bio: payload.bio,
            expertise: payload.expertise ?? [],
            avatarUrl: payload.avatarUrl,
            heroImageUrl: payload.heroImageUrl,
            socials: payload.socials ?? {},
            isActive: payload.isActive ?? true,
        });
        return founder;
    },
    async adminUpdateFounder(id, updates) {
        if (updates.slug) {
            updates.slug = updates.slug.toLowerCase();
        }
        const founder = await coaching_model_1.Founder.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        });
        if (!founder) {
            throw new AppError_1.AppError("Founder not found", 404);
        }
        return founder;
    },
    // ---------- COACHING CONTENT ----------
    async listContentForUser(userTier, filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const query = {
            isPublished: filters.publishedOnly !== false,
        };
        if (filters.type) {
            query.type = filters.type;
        }
        if (filters.founderId && mongoose_1.Types.ObjectId.isValid(filters.founderId)) {
            query.founder = filters.founderId;
        }
        // Only show content user is allowed to see
        // free -> ["free"]
        // paid -> ["free", "paid"]
        // vip  -> ["free", "paid", "vip"]
        const tiers = userTier === "vip"
            ? ["free", "paid", "vip"]
            : userTier === "paid"
                ? ["free", "paid"]
                : ["free"];
        query.accessTier = { $in: tiers };
        const [items, total] = await Promise.all([
            coaching_model_1.CoachingContent.find(query)
                .populate({ path: "founder", select: founderPublicFields })
                .sort({ publishedAt: -1, createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            coaching_model_1.CoachingContent.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async getContentForUserById(id, userTier) {
        const content = await coaching_model_1.CoachingContent.findById(id).populate({
            path: "founder",
            select: founderPublicFields,
        });
        if (!content || !content.isPublished) {
            throw new AppError_1.AppError("Coaching content not found", 404);
        }
        const unlocked = (0, coaching_types_1.isUnlockedForTier)(userTier, content.accessTier);
        if (!unlocked) {
            throw new AppError_1.AppError("Your membership tier cannot access this content", 403);
        }
        return content;
    },
    async adminListContent(filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const query = {};
        if (typeof filters.publishedOnly === "boolean") {
            query.isPublished = filters.publishedOnly;
        }
        if (filters.type) {
            query.type = filters.type;
        }
        if (filters.founderId && mongoose_1.Types.ObjectId.isValid(filters.founderId)) {
            query.founder = filters.founderId;
        }
        const [items, total] = await Promise.all([
            coaching_model_1.CoachingContent.find(query)
                .populate({ path: "founder", select: founderPublicFields })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            coaching_model_1.CoachingContent.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async adminCreateContent(payload) {
        if (!payload.title || !payload.slug || !payload.type) {
            throw new AppError_1.AppError("title, slug and type are required", 400);
        }
        if (payload.founder !== undefined &&
            payload.founder !== null &&
            typeof payload.founder === "string" &&
            !mongoose_1.Types.ObjectId.isValid(payload.founder)) {
            throw new AppError_1.AppError("Invalid founder id", 400);
        }
        const exists = await coaching_model_1.CoachingContent.findOne({
            slug: payload.slug.toLowerCase(),
        });
        if (exists) {
            throw new AppError_1.AppError("Slug already in use", 400);
        }
        const durationSeconds = payload.durationSeconds === undefined
            ? undefined
            : payload.durationSeconds === null
                ? null
                : Math.max(0, payload.durationSeconds);
        const viewsCount = payload.viewsCount === undefined
            ? undefined
            : Math.max(0, payload.viewsCount ?? 0);
        const content = await coaching_model_1.CoachingContent.create({
            title: payload.title,
            slug: payload.slug.toLowerCase(),
            type: payload.type,
            founder: payload.founder,
            summary: payload.summary,
            body: payload.body,
            videoUrl: payload.videoUrl,
            thumbnailUrl: payload.thumbnailUrl,
            accessTier: payload.accessTier ?? "free",
            isPublished: payload.isPublished ?? false,
            publishedAt: payload.isPublished && !payload.publishedAt
                ? new Date()
                : payload.publishedAt,
            tags: payload.tags ?? [],
            durationSeconds,
            viewsCount,
        });
        return content;
    },
    async adminUpdateContent(id, updates) {
        if (updates.slug) {
            updates.slug = updates.slug.toLowerCase();
        }
        if (updates.founder !== undefined &&
            updates.founder !== null &&
            typeof updates.founder === "string" &&
            !mongoose_1.Types.ObjectId.isValid(updates.founder)) {
            throw new AppError_1.AppError("Invalid founder id", 400);
        }
        const sanitizedUpdates = { ...updates };
        if (updates.durationSeconds !== undefined) {
            sanitizedUpdates.durationSeconds =
                updates.durationSeconds === null
                    ? null
                    : Math.max(0, updates.durationSeconds);
        }
        if (updates.viewsCount !== undefined) {
            sanitizedUpdates.viewsCount = Math.max(0, updates.viewsCount ?? 0);
        }
        const content = await coaching_model_1.CoachingContent.findByIdAndUpdate(id, sanitizedUpdates, {
            new: true,
            runValidators: true,
        }).populate({ path: "founder", select: founderPublicFields });
        if (!content) {
            throw new AppError_1.AppError("Coaching content not found", 404);
        }
        return content;
    },
    // ---------- COACHING SESSIONS & BOOKINGS ----------
    async listSessionsForUser(userTier, filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const now = new Date();
        const query = {
            isPublished: filters.publishedOnly !== false,
            startAt: { $gte: filters.from ?? now },
        };
        if (filters.to) {
            query.startAt.$lte = filters.to;
        }
        if (filters.type) {
            query.type = filters.type;
        }
        if (filters.founderId && mongoose_1.Types.ObjectId.isValid(filters.founderId)) {
            query.founder = filters.founderId;
        }
        const tiers = userTier === "vip"
            ? ["free", "paid", "vip"]
            : userTier === "paid"
                ? ["free", "paid"]
                : ["free"];
        query.accessTier = { $in: tiers };
        const [items, total] = await Promise.all([
            coaching_model_1.CoachingSession.find(query)
                .populate({ path: "founder", select: founderPublicFields })
                .sort({ startAt: 1 })
                .skip((page - 1) * limit)
                .limit(limit),
            coaching_model_1.CoachingSession.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async getSessionForUserById(id, userTier) {
        const session = await coaching_model_1.CoachingSession.findById(id).populate({
            path: "founder",
            select: founderPublicFields,
        });
        if (!session || !session.isPublished) {
            throw new AppError_1.AppError("Coaching session not found", 404);
        }
        const unlocked = (0, coaching_types_1.isUnlockedForTier)(userTier, session.accessTier);
        if (!unlocked) {
            throw new AppError_1.AppError("Your membership tier cannot access this session", 403);
        }
        return session;
    },
    async bookSessionForUser(sessionId, userId, userTier) {
        const session = await coaching_model_1.CoachingSession.findById(sessionId);
        if (!session || !session.isPublished || !session.isBookable) {
            throw new AppError_1.AppError("Session not available for booking", 400);
        }
        const unlocked = (0, coaching_types_1.isUnlockedForTier)(userTier, session.accessTier);
        if (!unlocked) {
            throw new AppError_1.AppError("Your membership tier cannot book this session", 403);
        }
        const now = new Date();
        if (session.endAt <= now) {
            throw new AppError_1.AppError("This session has already ended", 400);
        }
        // Capacity check
        if (session.maxParticipants && session.maxParticipants > 0) {
            const bookedCount = await coaching_model_1.CoachingSessionBooking.countDocuments({
                session: session._id,
                status: "booked",
            });
            if (bookedCount >= session.maxParticipants) {
                throw new AppError_1.AppError("Session is fully booked", 400);
            }
        }
        // Prevent duplicate active booking
        const existing = await coaching_model_1.CoachingSessionBooking.findOne({
            session: session._id,
            user: userId,
            status: "booked",
        });
        if (existing) {
            return existing; // Idempotent
        }
        const booking = await coaching_model_1.CoachingSessionBooking.create({
            session: session._id,
            user: userId,
            status: "booked",
        });
        return booking;
    },
    async listBookingsForUser(userId, page = 1, limit = 20) {
        const [items, total] = await Promise.all([
            coaching_model_1.CoachingSessionBooking.find({ user: userId })
                .populate({
                path: "session",
                populate: { path: "founder", select: founderPublicFields },
            })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            coaching_model_1.CoachingSessionBooking.countDocuments({ user: userId }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async adminListSessions(filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const query = {};
        if (typeof filters.publishedOnly === "boolean") {
            query.isPublished = filters.publishedOnly;
        }
        if (filters.type) {
            query.type = filters.type;
        }
        if (filters.from || filters.to) {
            query.startAt = {};
            if (filters.from)
                query.startAt.$gte = filters.from;
            if (filters.to)
                query.startAt.$lte = filters.to;
        }
        if (filters.founderId && mongoose_1.Types.ObjectId.isValid(filters.founderId)) {
            query.founder = filters.founderId;
        }
        const [items, total] = await Promise.all([
            coaching_model_1.CoachingSession.find(query)
                .populate({ path: "founder", select: founderPublicFields })
                .sort({ startAt: 1 })
                .skip((page - 1) * limit)
                .limit(limit),
            coaching_model_1.CoachingSession.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async adminCreateSession(payload) {
        if (!payload.title || !payload.founder || !payload.startAt || !payload.endAt) {
            throw new AppError_1.AppError("title, founder, startAt, endAt are required", 400);
        }
        if (payload.endAt <= payload.startAt) {
            throw new AppError_1.AppError("endAt must be after startAt", 400);
        }
        const session = await coaching_model_1.CoachingSession.create({
            title: payload.title,
            founder: payload.founder,
            type: payload.type ?? "group",
            description: payload.description,
            startAt: payload.startAt,
            endAt: payload.endAt,
            accessTier: payload.accessTier ?? "paid",
            maxParticipants: payload.maxParticipants ?? null,
            isPublished: payload.isPublished ?? true,
            isBookable: payload.isBookable ?? true,
        });
        return session;
    },
    async adminUpdateSession(id, updates) {
        if (updates.startAt && updates.endAt && updates.endAt <= updates.startAt) {
            throw new AppError_1.AppError("endAt must be after startAt", 400);
        }
        const session = await coaching_model_1.CoachingSession.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        }).populate({ path: "founder", select: founderPublicFields });
        if (!session) {
            throw new AppError_1.AppError("Coaching session not found", 404);
        }
        return session;
    },
};
