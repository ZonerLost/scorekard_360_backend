"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUpdateSession = exports.adminCreateSession = exports.adminListSessions = exports.adminUpdateContent = exports.adminCreateContent = exports.adminListContent = exports.adminUpdateFounder = exports.adminCreateFounder = exports.adminListFounders = exports.getMyCoachingBookings = exports.bookCoachingSession = exports.getCoachingSessionDetails = exports.getCoachingSessionsForUser = exports.getCoachingContentDetails = exports.getCoachingContentForUser = exports.getFounderBySlug = exports.getPublicFounders = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const coaching_service_1 = require("./coaching.service");
const notification_service_1 = require("../notifications/notification.service");
// ---------- FOUNDERS ----------
// GET /api/coaching/founders/public
exports.getPublicFounders = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const founders = await coaching_service_1.coachingService.listActiveFounders();
    res.json((0, apiResponse_1.successResponse)(founders, "Founders fetched"));
});
// GET /api/coaching/founders/:slug
exports.getFounderBySlug = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const founder = await coaching_service_1.coachingService.getFounderBySlug(req.params.slug);
    res.json((0, apiResponse_1.successResponse)(founder, "Founder profile fetched"));
});
// ---------- COACHING CONTENT ----------
// GET /api/coaching/content
exports.getCoachingContentForUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = req.query.type || undefined;
    const founderId = req.query.founderId || undefined;
    const result = await coaching_service_1.coachingService.listContentForUser(req.user.membershipTier, {
        page,
        limit,
        type,
        founderId,
        publishedOnly: true,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Coaching content fetched"));
});
// GET /api/coaching/content/:id
exports.getCoachingContentDetails = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const content = await coaching_service_1.coachingService.getContentForUserById(req.params.id, req.user.membershipTier);
    res.json((0, apiResponse_1.successResponse)(content, "Coaching content fetched"));
});
// ---------- COACHING SESSIONS & BOOKINGS ----------
// GET /api/coaching/sessions
exports.getCoachingSessionsForUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = req.query.type || undefined;
    const founderId = req.query.founderId || undefined;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const result = await coaching_service_1.coachingService.listSessionsForUser(req.user.membershipTier, {
        page,
        limit,
        type,
        founderId,
        from,
        to,
        publishedOnly: true,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Coaching sessions fetched"));
});
// GET /api/coaching/sessions/:id
exports.getCoachingSessionDetails = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const session = await coaching_service_1.coachingService.getSessionForUserById(req.params.id, req.user.membershipTier);
    res.json((0, apiResponse_1.successResponse)(session, "Coaching session fetched"));
});
// POST /api/coaching/sessions/:id/book
exports.bookCoachingSession = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const booking = await coaching_service_1.coachingService.bookSessionForUser(req.params.id, req.user.id, req.user.membershipTier);
    res
        .status(201)
        .json((0, apiResponse_1.successResponse)(booking, "Coaching session booked successfully"));
    const userId = req.user.id;
    const sessionId = req.params.id;
    const membershipTier = req.user.membershipTier;
    setImmediate(() => {
        const sessionPromise = coaching_service_1.coachingService
            .getSessionForUserById(sessionId, membershipTier)
            .catch(() => null);
        notification_service_1.notificationService.fireAndForget(sessionPromise.then((session) => notification_service_1.notificationService.notifyUser(userId, {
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
        }, { ignoreDuplicate: true })), `coaching:book:${userId}:${sessionId}`);
        notification_service_1.notificationService.fireAndForget(sessionPromise.then((session) => notification_service_1.notificationService.notifyAdmins({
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
        })), `admin:coaching:book:${userId}:${sessionId}`);
    });
});
// GET /api/coaching/me/bookings
exports.getMyCoachingBookings = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const result = await coaching_service_1.coachingService.listBookingsForUser(req.user.id, page, limit);
    res.json((0, apiResponse_1.successResponse)(result, "Your coaching bookings fetched"));
});
// Admin content & sessions are handled via service from routes.
// No extra controller wrappers needed beyond above unless you want separate functions,
// but it's cleaner to keep admin logic in dedicated handlers:
// GET /api/coaching/admin/founders
exports.adminListFounders = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const founders = await coaching_service_1.coachingService.adminListFounders();
    res.json((0, apiResponse_1.successResponse)(founders, "Admin: founders fetched"));
});
// POST /api/coaching/admin/founders
exports.adminCreateFounder = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const founder = await coaching_service_1.coachingService.adminCreateFounder(req.body);
    res.status(201).json((0, apiResponse_1.successResponse)(founder, "Founder created"));
});
// PUT /api/coaching/admin/founders/:id
exports.adminUpdateFounder = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const founder = await coaching_service_1.coachingService.adminUpdateFounder(req.params.id, req.body);
    res.json((0, apiResponse_1.successResponse)(founder, "Founder updated"));
});
// GET /api/coaching/admin/content
exports.adminListContent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = req.query.type || undefined;
    const founderId = req.query.founderId || undefined;
    const publishedOnly = typeof req.query.publishedOnly === "string"
        ? req.query.publishedOnly === "true"
        : undefined;
    const result = await coaching_service_1.coachingService.adminListContent({
        page,
        limit,
        type,
        founderId,
        publishedOnly,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Admin: coaching content fetched"));
});
// POST /api/coaching/admin/content
exports.adminCreateContent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const content = await coaching_service_1.coachingService.adminCreateContent(req.body);
    res.status(201).json((0, apiResponse_1.successResponse)(content, "Coaching content created"));
});
// PUT /api/coaching/admin/content/:id
exports.adminUpdateContent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const content = await coaching_service_1.coachingService.adminUpdateContent(req.params.id, req.body);
    res.json((0, apiResponse_1.successResponse)(content, "Coaching content updated"));
});
// GET /api/coaching/admin/sessions
exports.adminListSessions = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const type = req.query.type || undefined;
    const founderId = req.query.founderId || undefined;
    const from = req.query.from ? new Date(String(req.query.from)) : undefined;
    const to = req.query.to ? new Date(String(req.query.to)) : undefined;
    const publishedOnly = typeof req.query.publishedOnly === "string"
        ? req.query.publishedOnly === "true"
        : undefined;
    const result = await coaching_service_1.coachingService.adminListSessions({
        page,
        limit,
        type,
        founderId,
        from,
        to,
        publishedOnly,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Admin: coaching sessions fetched"));
});
// POST /api/coaching/admin/sessions
exports.adminCreateSession = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const session = await coaching_service_1.coachingService.adminCreateSession(req.body);
    res.status(201).json((0, apiResponse_1.successResponse)(session, "Coaching session created"));
});
// PUT /api/coaching/admin/sessions/:id
exports.adminUpdateSession = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const session = await coaching_service_1.coachingService.adminUpdateSession(req.params.id, req.body);
    res.json((0, apiResponse_1.successResponse)(session, "Coaching session updated"));
});
