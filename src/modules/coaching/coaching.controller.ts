import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { coachingService } from "./coaching.service";
import type {
  CoachingContentType,
  CoachingSessionType,
} from "./coaching.types";
import type { AuthRequest } from "../../middlewares/auth.middleware";
import { notificationService } from "../notifications/notification.service";
import { buildS3Key, uploadBufferToS3 } from "../../utils/s3.utils";
import { compressImage } from "../../utils/media.utils";
import { singleParam } from "../../utils/express.utils";

// ---------- FOUNDERS ----------

// GET /api/coaching/founders/public
export const getPublicFounders = asyncHandler(
  async (_req: Request, res: Response) => {
    const founders = await coachingService.listActiveFounders();
    res.json(successResponse(founders, "Founders fetched"));
  }
);

// GET /api/coaching/founders/:slug
export const getFounderBySlug = asyncHandler(
  async (req: Request, res: Response) => {
    const slug = singleParam(req.params.slug);
    const founder = await coachingService.getFounderBySlug(slug);
    res.json(successResponse(founder, "Founder profile fetched"));
  }
);

// ---------- COACHING CONTENT ----------

// GET /api/coaching/content
export const getCoachingContentForUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = (req.query.type as CoachingContentType) || undefined;
    const founderId = (req.query.founderId as string) || undefined;

    const result = await coachingService.listContentForUser(
      req.user.membershipTier,
      {
        page,
        limit,
        type,
        founderId,
        publishedOnly: true,
      }
    );

    res.json(successResponse(result, "Coaching content fetched"));
  }
);

// GET /api/coaching/content/:id
export const getCoachingContentDetails = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const contentId = singleParam(req.params.id);
    const content = await coachingService.getContentForUserById(
      contentId,
      req.user.membershipTier
    );

    res.json(successResponse(content, "Coaching content fetched"));
  }
);

// ---------- COACHING SESSIONS & BOOKINGS ----------

// GET /api/coaching/sessions
export const getCoachingSessionsForUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = (req.query.type as CoachingSessionType) || undefined;
    const founderId = (req.query.founderId as string) || undefined;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;

    const result = await coachingService.listSessionsForUser(
      req.user.membershipTier,
      {
        page,
        limit,
        type,
        founderId,
        from,
        to,
        publishedOnly: true,
      }
    );

    res.json(successResponse(result, "Coaching sessions fetched"));
  }
);

// GET /api/coaching/sessions/:id
export const getCoachingSessionDetails = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const sessionId = singleParam(req.params.id);
    const session = await coachingService.getSessionForUserById(
      sessionId,
      req.user.membershipTier
    );

    res.json(successResponse(session, "Coaching session fetched"));
  }
);

// POST /api/coaching/sessions/:id/book
export const bookCoachingSession = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const sessionId = singleParam(req.params.id);
    const booking = await coachingService.bookSessionForUser(
      sessionId,
      req.user.id,
      req.user.membershipTier
    );

    res
      .status(201)
      .json(successResponse(booking, "Coaching session booked successfully"));

    const userId = req.user.id;
    const membershipTier = req.user.membershipTier;

    setImmediate(() => {
      const sessionPromise = coachingService
        .getSessionForUserById(sessionId, membershipTier)
        .catch(() => null);

      notificationService.fireAndForget(
        sessionPromise.then((session) =>
          notificationService.notifyUser(
            userId,
            {
              type: "coaching",
              level: "success",
              title: "Session booked",
              message: session
                ? `Your coaching session "${session.title}" is booked.`
                : "Your coaching session is booked.",
              data: {
                sessionId,
                sessionTitle: session ? session.title : undefined,
              },
              dedupeKey: `coaching:book:${userId}:${sessionId}`,
            },
            { ignoreDuplicate: true }
          )
        ),
        `coaching:book:${userId}:${sessionId}`
      );

      notificationService.fireAndForget(
        sessionPromise.then((session) =>
          notificationService.notifyAdmins({
            type: "coaching",
            level: "info",
            title: "Session booked",
            message: session
              ? `Session booked • ${session.title} • userId: ${userId}`
              : `Session booked • userId: ${userId}`,
            data: {
              userId,
              sessionId,
              sessionTitle: session ? session.title : undefined,
            },
            dedupeKey: `admin:coaching:book:${userId}:${sessionId}`,
          })
        ),
        `admin:coaching:book:${userId}:${sessionId}`
      );
    });
  }
);

// GET /api/coaching/me/bookings
export const getMyCoachingBookings = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await coachingService.listBookingsForUser(
      req.user.id,
      page,
      limit
    );

    res.json(successResponse(result, "Your coaching bookings fetched"));
  }
);

// ---------- ADMIN ----------


// Admin content & sessions are handled via service from routes.
// No extra controller wrappers needed beyond above unless you want separate functions,
// but it's cleaner to keep admin logic in dedicated handlers:

// GET /api/coaching/admin/founders
export const adminListFounders = asyncHandler(
  async (_req: AuthRequest, res: Response) => {
    const founders = await coachingService.adminListFounders();
    res.json(successResponse(founders, "Admin: founders fetched"));
  }
);

// POST /api/coaching/admin/founders
export const adminCreateFounder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const payload: any = { ...req.body };

    const files =
      req.files && !Array.isArray(req.files)
        ? (req.files as Record<string, Express.Multer.File[]>)
        : undefined;
    const avatarFile = files?.avatar?.[0];
    const heroFile = files?.heroImage?.[0];

    if (avatarFile) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(avatarFile.buffer, avatarFile.mimetype);
      const originalWithWebp =
        avatarFile.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "founders/avatars",
        originalName: originalWithWebp,
        userId: req.user.id,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      payload.avatarUrl = uploaded.url;
      payload.avatarKey = uploaded.key;
    }

    if (heroFile) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(heroFile.buffer, heroFile.mimetype);
      const originalWithWebp =
        heroFile.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "founders/hero",
        originalName: originalWithWebp,
        userId: req.user.id,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      payload.heroImageUrl = uploaded.url;
      payload.heroImageKey = uploaded.key;
    }

    const founder = await coachingService.adminCreateFounder(payload);
    res.status(201).json(successResponse(founder, "Founder created"));
  }
);

// PUT /api/coaching/admin/founders/:id
export const adminUpdateFounder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const updates: any = { ...req.body };
    const founderId = singleParam(req.params.id);

    const files =
      req.files && !Array.isArray(req.files)
        ? (req.files as Record<string, Express.Multer.File[]>)
        : undefined;
    const avatarFile = files?.avatar?.[0];
    const heroFile = files?.heroImage?.[0];

    if (avatarFile) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(avatarFile.buffer, avatarFile.mimetype);
      const originalWithWebp =
        avatarFile.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "founders/avatars",
        originalName: originalWithWebp,
        userId: req.user.id,
        entityId: founderId,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      updates.avatarUrl = uploaded.url;
      updates.avatarKey = uploaded.key;
    }

    if (heroFile) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(heroFile.buffer, heroFile.mimetype);
      const originalWithWebp =
        heroFile.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "founders/hero",
        originalName: originalWithWebp,
        userId: req.user.id,
        entityId: founderId,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      updates.heroImageUrl = uploaded.url;
      updates.heroImageKey = uploaded.key;
    }

    const founder = await coachingService.adminUpdateFounder(
      founderId,
      updates
    );
    res.json(successResponse(founder, "Founder updated"));
  }
);

export const adminDeleteFounder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const founderId = singleParam(req.params.id);
    const result = await coachingService.adminDeleteFounder(founderId);
    res.json(successResponse(result, "Founder deleted"));
  }
);

// GET /api/coaching/admin/content
export const adminListContent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = (req.query.type as CoachingContentType) || undefined;
    const founderId = (req.query.founderId as string) || undefined;
    const publishedOnly =
      typeof req.query.publishedOnly === "string"
        ? req.query.publishedOnly === "true"
        : undefined;

    const result = await coachingService.adminListContent({
      page,
      limit,
      type,
      founderId,
      publishedOnly,
    });

    res.json(successResponse(result, "Admin: coaching content fetched"));
  }
);

// POST /api/coaching/admin/content
export const adminCreateContent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const payload: any = { ...req.body };

    const file = req.file;
    if (file) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "coaching/thumbnails",
        originalName: originalWithWebp,
        userId: req.user.id,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      payload.thumbnailUrl = uploaded.url;
      payload.thumbnailKey = uploaded.key;
    }

    const content = await coachingService.adminCreateContent(payload);
    res.status(201).json(successResponse(content, "Coaching content created"));
  }
);

// PUT /api/coaching/admin/content/:id
export const adminUpdateContent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const updates: any = { ...req.body };
    const contentId = singleParam(req.params.id);

    const file = req.file;
    if (file) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;
      const key = buildS3Key({
        folder: "coaching/thumbnails",
        originalName: originalWithWebp,
        userId: req.user.id,
        entityId: contentId,
      });
      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });
      updates.thumbnailUrl = uploaded.url;
      updates.thumbnailKey = uploaded.key;
    }

    const content = await coachingService.adminUpdateContent(
      contentId,
      updates
    );
    res.json(successResponse(content, "Coaching content updated"));
  }
);

export const adminDeleteContent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const contentId = singleParam(req.params.id);
    const result = await coachingService.adminDeleteContent(contentId);
    res.json(successResponse(result, "Coaching content deleted"));
  }
);

// GET /api/coaching/admin/sessions
export const adminListSessions = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = (req.query.type as CoachingSessionType) || undefined;
    const founderId = (req.query.founderId as string) || undefined;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const publishedOnly =
      typeof req.query.publishedOnly === "string"
        ? req.query.publishedOnly === "true"
        : undefined;

    const result = await coachingService.adminListSessions({
      page,
      limit,
      type,
      founderId,
      from,
      to,
      publishedOnly,
    });

    res.json(successResponse(result, "Admin: coaching sessions fetched"));
  }
);

// POST /api/coaching/admin/sessions
export const adminCreateSession = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const session = await coachingService.adminCreateSession(req.body);
    res.status(201).json(successResponse(session, "Coaching session created"));
  }
);

// PUT /api/coaching/admin/sessions/:id
export const adminUpdateSession = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const sessionId = singleParam(req.params.id);
    const session = await coachingService.adminUpdateSession(
      sessionId,
      req.body
    );
    res.json(successResponse(session, "Coaching session updated"));
  }
);
