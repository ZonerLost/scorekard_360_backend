import {
  Founder,
  IFounder,
  CoachingContent,
  CoachingSession,
  CoachingSessionBooking,
  ICoachingContent,
  ICoachingSession,
} from "./coaching.model";
import {
  CoachingContentFilterOptions,
  CoachingSessionFilterOptions,
  isUnlockedForTier,
} from "./coaching.types";
import type { MembershipTier } from "../user/user.model";
import { AppError } from "../../utils/AppError";
import { Types } from "mongoose";
import { extractS3KeyFromUrl, fireAndForgetDelete } from "../../utils/s3.utils";

const founderPublicFields =
  "name slug title industry bio expertise avatarUrl heroImageUrl socials isActive email";

export const coachingService = {
  // ---------- FOUNDERS (PUBLIC + ADMIN) ----------

  async listActiveFounders() {
    return Founder.find({ isActive: true }).sort({ createdAt: 1 });
  },

  async getFounderBySlug(slug: string) {
    const founder = await Founder.findOne({ slug, isActive: true });
    if (!founder) {
      throw new AppError("Founder not found", 404);
    }
    return founder;
  },

  async adminListFounders() {
    return Founder.find().sort({ createdAt: 1 });
  },

  async adminCreateFounder(payload: Partial<IFounder>) {
    if (!payload.name || !payload.slug || !payload.bio) {
      throw new AppError("name, slug and bio are required", 400);
    }

    const exists = await Founder.findOne({ slug: payload.slug.toLowerCase() });
    if (exists) {
      throw new AppError("Slug already in use", 400);
    }

    const founder = await Founder.create({
      name: payload.name,
      slug: payload.slug.toLowerCase(),
      title: payload.title,
      industry: payload.industry,
      bio: payload.bio,
      expertise: payload.expertise ?? [],
      avatarUrl: payload.avatarUrl,
      avatarKey: payload.avatarKey,
      heroImageUrl: payload.heroImageUrl,
      heroImageKey: payload.heroImageKey,
      socials: payload.socials ?? {},
      isActive: payload.isActive ?? true,
    });

    return founder;
  },

  async adminUpdateFounder(id: string, updates: Partial<IFounder>) {
    if (updates.slug) {
      updates.slug = updates.slug.toLowerCase();
    }

    let keysToDelete: string[] = [];
    if (
      updates.avatarUrl !== undefined ||
      updates.avatarKey !== undefined ||
      updates.heroImageUrl !== undefined ||
      updates.heroImageKey !== undefined
    ) {
      const existing = await Founder.findById(id).select(
        "avatarUrl avatarKey heroImageUrl heroImageKey"
      );
      if (!existing) {
        throw new AppError("Founder not found", 404);
      }

      const oldAvatarKey =
        existing.avatarKey || extractS3KeyFromUrl(existing.avatarUrl || "");
      const oldHeroKey =
        existing.heroImageKey ||
        extractS3KeyFromUrl(existing.heroImageUrl || "");

      const newAvatarKey = updates.avatarKey ?? existing.avatarKey ?? null;
      const newHeroKey = updates.heroImageKey ?? existing.heroImageKey ?? null;

      const avatarChanged =
        (updates.avatarUrl !== undefined &&
          updates.avatarUrl !== existing.avatarUrl) ||
        (updates.avatarKey !== undefined &&
          updates.avatarKey !== existing.avatarKey);

      const heroChanged =
        (updates.heroImageUrl !== undefined &&
          updates.heroImageUrl !== existing.heroImageUrl) ||
        (updates.heroImageKey !== undefined &&
          updates.heroImageKey !== existing.heroImageKey);

      if (oldAvatarKey && avatarChanged && newAvatarKey !== oldAvatarKey) {
        keysToDelete.push(oldAvatarKey);
      }

      if (oldHeroKey && heroChanged && newHeroKey !== oldHeroKey) {
        keysToDelete.push(oldHeroKey);
      }
    }

    const founder = await Founder.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!founder) {
      throw new AppError("Founder not found", 404);
    }

    if (keysToDelete.length) {
      fireAndForgetDelete(keysToDelete);
    }

    return founder;
  },

  async adminDeleteFounder(id: string) {
    const existing = await Founder.findById(id).select(
      "avatarUrl avatarKey heroImageUrl heroImageKey"
    );
    if (!existing) {
      throw new AppError("Founder not found", 404);
    }

    const keys = [
      existing.avatarKey || extractS3KeyFromUrl(existing.avatarUrl || ""),
      existing.heroImageKey || extractS3KeyFromUrl(existing.heroImageUrl || ""),
    ].filter(Boolean) as string[];

    await Founder.findByIdAndDelete(id);

    if (keys.length) {
      fireAndForgetDelete(keys);
    }

    return { deleted: true };
  },

  // ---------- COACHING CONTENT ----------

  async listContentForUser(
    userTier: MembershipTier,
    filters: CoachingContentFilterOptions
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const query: Record<string, any> = {
      isPublished: filters.publishedOnly !== false,
    };

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.founderId && Types.ObjectId.isValid(filters.founderId)) {
      query.founder = filters.founderId;
    }

    // Only show content user is allowed to see
    // free -> ["free"]
    // paid -> ["free", "paid"]
    // vip  -> ["free", "paid", "vip"]
    const tiers: MembershipTier[] =
      userTier === "vip"
        ? ["free", "paid", "vip"]
        : userTier === "paid"
        ? ["free", "paid"]
        : ["free"];

    query.accessTier = { $in: tiers };

    const [items, total] = await Promise.all([
      CoachingContent.find(query)
        .populate({ path: "founder", select: founderPublicFields })
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      CoachingContent.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async getContentForUserById(id: string, userTier: MembershipTier) {
    const content = await CoachingContent.findById(id).populate({
      path: "founder",
      select: founderPublicFields,
    });
    if (!content || !content.isPublished) {
      throw new AppError("Coaching content not found", 404);
    }

    const unlocked = isUnlockedForTier(userTier, content.accessTier);
    if (!unlocked) {
      throw new AppError("Your membership tier cannot access this content", 403);
    }

    return content;
  },

  async adminListContent(filters: CoachingContentFilterOptions) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const query: Record<string, any> = {};

    if (typeof filters.publishedOnly === "boolean") {
      query.isPublished = filters.publishedOnly;
    }

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.founderId && Types.ObjectId.isValid(filters.founderId)) {
      query.founder = filters.founderId;
    }

    const [items, total] = await Promise.all([
      CoachingContent.find(query)
        .populate({ path: "founder", select: founderPublicFields })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      CoachingContent.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminCreateContent(payload: Partial<ICoachingContent>) {
    if (!payload.title || !payload.slug || !payload.type) {
      throw new AppError("title, slug and type are required", 400);
    }

    if (
      payload.founder !== undefined &&
      payload.founder !== null &&
      typeof payload.founder === "string" &&
      !Types.ObjectId.isValid(payload.founder)
    ) {
      throw new AppError("Invalid founder id", 400);
    }

    const exists = await CoachingContent.findOne({
      slug: payload.slug.toLowerCase(),
    });
    if (exists) {
      throw new AppError("Slug already in use", 400);
    }

    const durationSeconds =
      payload.durationSeconds === undefined
        ? undefined
        : payload.durationSeconds === null
        ? null
        : Math.max(0, payload.durationSeconds);

    const viewsCount =
      payload.viewsCount === undefined
        ? undefined
        : Math.max(0, payload.viewsCount ?? 0);

    const content = await CoachingContent.create({
      title: payload.title,
      slug: payload.slug.toLowerCase(),
      type: payload.type,
      founder: payload.founder,
      summary: payload.summary,
      body: payload.body,
      videoUrl: payload.videoUrl,
      videoKey: payload.videoKey,
      thumbnailUrl: payload.thumbnailUrl,
      thumbnailKey: payload.thumbnailKey,
      accessTier: payload.accessTier ?? "free",
      isPublished: payload.isPublished ?? false,
      publishedAt:
        payload.isPublished && !payload.publishedAt
          ? new Date()
          : payload.publishedAt,
      tags: payload.tags ?? [],
      durationSeconds,
      viewsCount,
    });

    return content;
  },

  async adminUpdateContent(id: string, updates: Partial<ICoachingContent>) {
    if (updates.slug) {
      updates.slug = updates.slug.toLowerCase();
    }

    if (
      updates.founder !== undefined &&
      updates.founder !== null &&
      typeof updates.founder === "string" &&
      !Types.ObjectId.isValid(updates.founder)
    ) {
      throw new AppError("Invalid founder id", 400);
    }

    const sanitizedUpdates: Partial<ICoachingContent> = { ...updates };

    if (updates.durationSeconds !== undefined) {
      sanitizedUpdates.durationSeconds =
        updates.durationSeconds === null
          ? null
          : Math.max(0, updates.durationSeconds);
    }

    if (updates.viewsCount !== undefined) {
      sanitizedUpdates.viewsCount = Math.max(0, updates.viewsCount ?? 0);
    }

    let keysToDelete: string[] = [];
    if (
      updates.videoUrl !== undefined ||
      updates.videoKey !== undefined ||
      updates.thumbnailUrl !== undefined ||
      updates.thumbnailKey !== undefined
    ) {
      const existing = await CoachingContent.findById(id).select(
        "videoUrl videoKey thumbnailUrl thumbnailKey"
      );
      if (!existing) {
        throw new AppError("Coaching content not found", 404);
      }

      const oldVideoKey =
        existing.videoKey || extractS3KeyFromUrl(existing.videoUrl || "");
      const oldThumbKey =
        existing.thumbnailKey ||
        extractS3KeyFromUrl(existing.thumbnailUrl || "");

      const newVideoKey = updates.videoKey ?? existing.videoKey ?? null;
      const newThumbKey = updates.thumbnailKey ?? existing.thumbnailKey ?? null;

      const videoChanged =
        (updates.videoUrl !== undefined &&
          updates.videoUrl !== existing.videoUrl) ||
        (updates.videoKey !== undefined &&
          updates.videoKey !== existing.videoKey);

      const thumbChanged =
        (updates.thumbnailUrl !== undefined &&
          updates.thumbnailUrl !== existing.thumbnailUrl) ||
        (updates.thumbnailKey !== undefined &&
          updates.thumbnailKey !== existing.thumbnailKey);

      if (oldVideoKey && videoChanged && newVideoKey !== oldVideoKey) {
        keysToDelete.push(oldVideoKey);
      }

      if (oldThumbKey && thumbChanged && newThumbKey !== oldThumbKey) {
        keysToDelete.push(oldThumbKey);
      }
    }

    const content = await CoachingContent.findByIdAndUpdate(
      id,
      sanitizedUpdates,
      {
        new: true,
        runValidators: true,
      }
    ).populate({ path: "founder", select: founderPublicFields });

    if (!content) {
      throw new AppError("Coaching content not found", 404);
    }

    if (keysToDelete.length) {
      fireAndForgetDelete(keysToDelete);
    }

    return content;
  },

  async adminDeleteContent(id: string) {
    const existing = await CoachingContent.findById(id).select(
      "videoUrl videoKey thumbnailUrl thumbnailKey"
    );
    if (!existing) {
      throw new AppError("Coaching content not found", 404);
    }

    const keys = [
      existing.videoKey || extractS3KeyFromUrl(existing.videoUrl || ""),
      existing.thumbnailKey ||
        extractS3KeyFromUrl(existing.thumbnailUrl || ""),
    ].filter(Boolean) as string[];

    await CoachingContent.findByIdAndDelete(id);

    if (keys.length) {
      fireAndForgetDelete(keys);
    }

    return { deleted: true };
  },

  // ---------- COACHING SESSIONS & BOOKINGS ----------

  async listSessionsForUser(
    userTier: MembershipTier,
    filters: CoachingSessionFilterOptions
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const now = new Date();
    const query: Record<string, any> = {
      isPublished: filters.publishedOnly !== false,
      startAt: { $gte: filters.from ?? now },
    };

    if (filters.to) {
      query.startAt.$lte = filters.to;
    }

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.founderId && Types.ObjectId.isValid(filters.founderId)) {
      query.founder = filters.founderId;
    }

    const tiers: MembershipTier[] =
      userTier === "vip"
        ? ["free", "paid", "vip"]
        : userTier === "paid"
        ? ["free", "paid"]
        : ["free"];

    query.accessTier = { $in: tiers };

    const [items, total] = await Promise.all([
      CoachingSession.find(query)
        .populate({ path: "founder", select: founderPublicFields })
        .sort({ startAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      CoachingSession.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async getSessionForUserById(id: string, userTier: MembershipTier) {
    const session = await CoachingSession.findById(id).populate({
      path: "founder",
      select: founderPublicFields,
    });
    if (!session || !session.isPublished) {
      throw new AppError("Coaching session not found", 404);
    }

    const unlocked = isUnlockedForTier(userTier, session.accessTier);
    if (!unlocked) {
      throw new AppError("Your membership tier cannot access this session", 403);
    }

    return session;
  },

  async bookSessionForUser(
    sessionId: string,
    userId: string,
    userTier: MembershipTier
  ) {
    const session = await CoachingSession.findById(sessionId);
    
    if (!session || !session.isPublished || !session.isBookable) {
      throw new AppError("Session not available for booking", 400);
    }
    const unlocked = isUnlockedForTier(userTier, session.accessTier);
    if (!unlocked) {
      throw new AppError("Your membership tier cannot book this session", 403);
    }

    const now = new Date();
    if (session.endAt <= now) {
      throw new AppError("This session has already ended", 400);
    }

    // Capacity check
    if (session.maxParticipants && session.maxParticipants > 0) {
      const bookedCount = await CoachingSessionBooking.countDocuments({
        session: session._id,
        status: "booked",
      });

      if (bookedCount >= session.maxParticipants) {
        throw new AppError("Session is fully booked", 400);
      }
    }

    // Prevent duplicate active booking
    const existing = await CoachingSessionBooking.findOne({
      session: session._id,
      user: userId,
      status: "booked",
    });

    if (existing) {
      return existing; // Idempotent
    }

    const booking = await CoachingSessionBooking.create({
      session: session._id,
      user: userId,
      status: "booked",
    });

    return booking;
  },

  async listBookingsForUser(userId: string, page = 1, limit = 20) {
    const [items, total] = await Promise.all([
      CoachingSessionBooking.find({ user: userId })
        .populate({
          path: "session",
          populate: { path: "founder", select: founderPublicFields },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      CoachingSessionBooking.countDocuments({ user: userId }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminListSessions(filters: CoachingSessionFilterOptions) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const query: Record<string, any> = {};

    if (typeof filters.publishedOnly === "boolean") {
      query.isPublished = filters.publishedOnly;
    }

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.from || filters.to) {
      query.startAt = {};
      if (filters.from) query.startAt.$gte = filters.from;
      if (filters.to) query.startAt.$lte = filters.to;
    }

    if (filters.founderId && Types.ObjectId.isValid(filters.founderId)) {
      query.founder = filters.founderId;
    }

    const [items, total] = await Promise.all([
      CoachingSession.find(query)
        .populate({ path: "founder", select: founderPublicFields })
        .sort({ startAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      CoachingSession.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminCreateSession(payload: Partial<ICoachingSession>) {
    if (!payload.title || !payload.founder || !payload.startAt || !payload.endAt) {
      throw new AppError("title, founder, startAt, endAt are required", 400);
    }

    if (payload.endAt <= payload.startAt) {
      throw new AppError("endAt must be after startAt", 400);
    }

    const session = await CoachingSession.create({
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

  async adminUpdateSession(id: string, updates: Partial<ICoachingSession>) {
    if (updates.startAt && updates.endAt && updates.endAt <= updates.startAt) {
      throw new AppError("endAt must be after startAt", 400);
    }

    const session = await CoachingSession.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate({ path: "founder", select: founderPublicFields });

    if (!session) {
      throw new AppError("Coaching session not found", 404);
    }

    return session;
  },
};
