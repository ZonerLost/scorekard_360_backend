import { Router } from "express";
import {
  getDiscountCategories,
  getPtmInfo,
  listOffersForUser,
  listNearbyOffers,
  getOfferDetails,
  redeemOffer,
  adminListOffers,
  adminCreateOffer,
  adminGetOfferById,
  adminUpdateOffer,
  adminDeleteOffer,
} from "./discounts.controller";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware";
import { uploadImageSingle } from "../../middlewares/upload.middleware";

export const discountsRouter = Router();

// ---------- PUBLIC ROUTES ----------
discountsRouter.get("/public/categories", getDiscountCategories);
discountsRouter.get("/public/ptm-info", getPtmInfo);

// ---------- AUTH-PROTECTED ROUTES ----------
discountsRouter.use(requireAuth);

// Admin routes first (to avoid conflict with /:id)
discountsRouter.get("/admin/offers", requireAdmin, adminListOffers);
discountsRouter.post(
  "/admin/offers",
  requireAdmin,
  uploadImageSingle("qrCode"),
  adminCreateOffer
);
discountsRouter.get("/admin/offers/:id", requireAdmin, adminGetOfferById);
discountsRouter.put(
  "/admin/offers/:id",
  requireAdmin,
  uploadImageSingle("qrCode"),
  adminUpdateOffer
);
discountsRouter.delete("/admin/offers/:id", requireAdmin, adminDeleteOffer);

// User routes
discountsRouter.get("/", listOffersForUser);
discountsRouter.get("/nearby", listNearbyOffers);
discountsRouter.get("/:id", getOfferDetails);
discountsRouter.post("/:id/redeem", redeemOffer);
