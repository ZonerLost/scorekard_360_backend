"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUpdateOffer = exports.adminGetOfferById = exports.adminCreateOffer = exports.adminListOffers = exports.redeemOffer = exports.getOfferDetails = exports.listNearbyOffers = exports.listOffersForUser = exports.getPtmInfo = exports.getDiscountCategories = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const discounts_service_1 = require("./discounts.service");
const notification_service_1 = require("../notifications/notification.service");
// ---------- PUBLIC ----------
// GET /api/discounts/public/categories
exports.getDiscountCategories = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const data = discounts_service_1.discountsService.getCategories();
    res.json((0, apiResponse_1.successResponse)(data, "Discount categories fetched"));
});
// GET /api/discounts/public/ptm-info
exports.getPtmInfo = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const data = discounts_service_1.discountsService.getPtmInfo();
    res.json((0, apiResponse_1.successResponse)(data, "PTM info fetched"));
});
// ---------- USER ----------
// GET /api/discounts
exports.listOffersForUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const category = req.query.category || undefined;
    const source = req.query.source || undefined;
    const result = await discounts_service_1.discountsService.listOffersForUser(req.user.membershipTier, {
        page,
        limit,
        category,
        source,
        activeOnly: true,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Discount offers fetched"));
});
// GET /api/discounts/nearby?lat=...&lng=...&radiusKm=10
exports.listNearbyOffers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radiusKm || 10);
    if (!Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        !Number.isFinite(radiusKm)) {
        throw new AppError_1.AppError("lat, lng and radiusKm must be valid numbers", 400);
    }
    const category = req.query.category || undefined;
    const source = req.query.source || undefined;
    const result = await discounts_service_1.discountsService.listNearbyOffersForUser(req.user.membershipTier, { lat, lng, radiusKm }, {
        category,
        source,
        activeOnly: true,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Nearby discount offers fetched"));
});
// GET /api/discounts/:id
exports.getOfferDetails = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const offer = await discounts_service_1.discountsService.getOfferForUserById(req.params.id, req.user.membershipTier);
    res.json((0, apiResponse_1.successResponse)(offer, "Discount offer fetched"));
});
// POST /api/discounts/:id/redeem
exports.redeemOffer = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user)
        throw new AppError_1.AppError("Unauthorized", 401);
    const data = await discounts_service_1.discountsService.redeemOfferForUser(req.params.id, req.user.id, req.user.membershipTier);
    res.status(201).json((0, apiResponse_1.successResponse)(data, "Discount offer redeemed"));
    const userId = req.user.id;
    const offerId = data.offerId;
    setImmediate(() => {
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
            type: "discount",
            level: "success",
            title: "Offer redeemed",
            message: `You redeemed "${data.title}" at ${data.merchantName}.`,
            data: { offerId, merchantName: data.merchantName, title: data.title },
            dedupeKey: `discount:redeem:${userId}:${offerId}`,
        }, { ignoreDuplicate: true }), `discount:redeem:${userId}:${offerId}`);
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
            type: "discount",
            level: "info",
            title: "Offer redeemed",
            message: `Offer redeemed • userId: ${userId} • ${data.merchantName} — ${data.title}`,
            data: { userId, offerId, merchantName: data.merchantName, title: data.title },
            dedupeKey: `admin:discount:redeem:${userId}:${offerId}`,
        }), `admin:discount:redeem:${userId}:${offerId}`);
    });
});
// ---------- ADMIN ----------
// GET /api/discounts/admin/offers
exports.adminListOffers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const category = req.query.category || undefined;
    const source = req.query.source || undefined;
    const result = await discounts_service_1.discountsService.adminListOffers(page, limit, {
        category,
        source,
        activeOnly: typeof req.query.activeOnly === "string"
            ? req.query.activeOnly === "true"
            : undefined,
    });
    res.json((0, apiResponse_1.successResponse)(result, "Admin: discount offers fetched"));
});
// POST /api/discounts/admin/offers
exports.adminCreateOffer = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const offer = await discounts_service_1.discountsService.adminCreateOffer(req.body);
    res.status(201).json((0, apiResponse_1.successResponse)(offer, "Discount offer created"));
});
// GET /api/discounts/admin/offers/:id
exports.adminGetOfferById = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const offer = await discounts_service_1.discountsService.adminGetOfferById(req.params.id);
    res.json((0, apiResponse_1.successResponse)(offer, "Admin: discount offer fetched"));
});
// PUT /api/discounts/admin/offers/:id
exports.adminUpdateOffer = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const offer = await discounts_service_1.discountsService.adminUpdateOffer(req.params.id, req.body);
    res.json((0, apiResponse_1.successResponse)(offer, "Admin: discount offer updated"));
});
