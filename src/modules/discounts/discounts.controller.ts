// src/modules/discounts/discounts.controller.ts
import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { discountsService } from "./discounts.service";
import type { DiscountCategory, DiscountSource } from "./discounts.types";
import type { AuthRequest } from "../../middlewares/auth.middleware";
import { notificationService } from "../notifications/notification.service";
import { buildS3Key, uploadBufferToS3 } from "../../utils/s3.utils";
import { compressImage } from "../../utils/media.utils";
import { singleParam } from "../../utils/express.utils";

// ---------- PUBLIC ----------

// GET /api/discounts/public/categories
export const getDiscountCategories = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = discountsService.getCategories();
    res.json(successResponse(data, "Discount categories fetched"));
  }
);

// GET /api/discounts/public/ptm-info
export const getPtmInfo = asyncHandler(async (_req: Request, res: Response) => {
  const data = discountsService.getPtmInfo();
  res.json(successResponse(data, "PTM info fetched"));
});

// ---------- USER ----------

// GET /api/discounts
export const listOffersForUser = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const category = (req.query.category as DiscountCategory) || undefined;
    const source = (req.query.source as DiscountSource) || undefined;

    const result = await discountsService.listOffersForUser(
      req.user.membershipTier,
      {
        page,
        limit,
        category,
        source,
        activeOnly: true,
      }
    );

    res.json(successResponse(result, "Discount offers fetched"));
  }
);

// GET /api/discounts/nearby?lat=...&lng=...&radiusKm=10
export const listNearbyOffers = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radiusKm || 10);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !Number.isFinite(radiusKm)
    ) {
      throw new AppError("lat, lng and radiusKm must be valid numbers", 400);
    }

    const category = (req.query.category as DiscountCategory) || undefined;
    const source = (req.query.source as DiscountSource) || undefined;

    const result = await discountsService.listNearbyOffersForUser(
      req.user.membershipTier,
      { lat, lng, radiusKm },
      {
        category,
        source,
        activeOnly: true,
      }
    );

    res.json(successResponse(result, "Nearby discount offers fetched"));
  }
);

// GET /api/discounts/:id
export const getOfferDetails = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const offerId = singleParam(req.params.id);
    const offer = await discountsService.getOfferForUserById(
      offerId,
      req.user.membershipTier
    );

    res.json(successResponse(offer, "Discount offer fetched"));
  }
);

// POST /api/discounts/:id/redeem
export const redeemOffer = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) throw new AppError("Unauthorized", 401);

    const offerId = singleParam(req.params.id);
    const data = await discountsService.redeemOfferForUser(
      offerId,
      req.user.id,
      req.user.membershipTier
    );

    res.status(201).json(successResponse(data, "Discount offer redeemed"));

    const userId = req.user.id;
    const redeemedOfferId = data.offerId;
    setImmediate(() => {
      notificationService.fireAndForget(
        notificationService.notifyUser(
          userId,
          {
            type: "discount",
            level: "success",
            title: "Offer redeemed",
            message: `You redeemed "${data.title}" at ${data.merchantName}.`,
            data: { offerId: redeemedOfferId, merchantName: data.merchantName, title: data.title },
            dedupeKey: `discount:redeem:${userId}:${redeemedOfferId}`,
          },
          { ignoreDuplicate: true }
        ),
        `discount:redeem:${userId}:${redeemedOfferId}`
      );

      notificationService.fireAndForget(
        notificationService.notifyAdmins({
          type: "discount",
          level: "info",
          title: "Offer redeemed",
          message: `Offer redeemed • userId: ${userId} • ${data.merchantName} — ${data.title}`,
          data: { userId, offerId: redeemedOfferId, merchantName: data.merchantName, title: data.title },
          dedupeKey: `admin:discount:redeem:${userId}:${redeemedOfferId}`,
        }),
        `admin:discount:redeem:${userId}:${redeemedOfferId}`
      );
    });
  }
);

// ---------- ADMIN ----------

// GET /api/discounts/admin/offers
export const adminListOffers = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const category = (req.query.category as DiscountCategory) || undefined;
    const source = (req.query.source as DiscountSource) || undefined;

    const result = await discountsService.adminListOffers(page, limit, {
      category,
      source,
      activeOnly:
        typeof req.query.activeOnly === "string"
          ? req.query.activeOnly === "true"
          : undefined,
    });

    res.json(successResponse(result, "Admin: discount offers fetched"));
  }
);

// POST /api/discounts/admin/offers
export const adminCreateOffer = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const payload: any = { ...req.body };

    const file = req.file;
    if (file) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

      const key = buildS3Key({
        folder: "discounts/qr",
        originalName: originalWithWebp,
        userId: req.user.id,
      });

      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });

      payload.qrCodeUrl = uploaded.url;
      payload.qrCodeKey = uploaded.key;
    }

    const offer = await discountsService.adminCreateOffer(payload);
    res.status(201).json(successResponse(offer, "Discount offer created"));
  }
);

// GET /api/discounts/admin/offers/:id
export const adminGetOfferById = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const offerId = singleParam(req.params.id);
    const offer = await discountsService.adminGetOfferById(offerId);
    res.json(successResponse(offer, "Admin: discount offer fetched"));
  }
);

// PUT /api/discounts/admin/offers/:id
export const adminUpdateOffer = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const updates: any = { ...req.body };
    const offerId = singleParam(req.params.id);

    const file = req.file;
    if (file) {
      if (!req.user) throw new AppError("Unauthorized", 401);
      const compressed = await compressImage(file.buffer, file.mimetype);
      const originalWithWebp =
        file.originalname.replace(/\.[^/.]+$/, "") + `.${compressed.ext}`;

      const key = buildS3Key({
        folder: "discounts/qr",
        originalName: originalWithWebp,
        userId: req.user.id,
        entityId: offerId,
      });

      const uploaded = await uploadBufferToS3({
        buffer: compressed.buffer,
        key,
        contentType: compressed.contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });

      updates.qrCodeUrl = uploaded.url;
      updates.qrCodeKey = uploaded.key;
    }

    const offer = await discountsService.adminUpdateOffer(
      offerId,
      updates
    );
    res.json(successResponse(offer, "Admin: discount offer updated"));
  }
);

export const adminDeleteOffer = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const offerId = singleParam(req.params.id);
    const result = await discountsService.adminDeleteOffer(offerId);
    res.json(successResponse(result, "Admin: discount offer deleted"));
  }
);
