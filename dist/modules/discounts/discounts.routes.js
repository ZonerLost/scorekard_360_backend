"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discountsRouter = void 0;
const express_1 = require("express");
const discounts_controller_1 = require("./discounts.controller");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
exports.discountsRouter = (0, express_1.Router)();
// ---------- PUBLIC ROUTES ----------
exports.discountsRouter.get("/public/categories", discounts_controller_1.getDiscountCategories);
exports.discountsRouter.get("/public/ptm-info", discounts_controller_1.getPtmInfo);
// ---------- AUTH-PROTECTED ROUTES ----------
exports.discountsRouter.use(auth_middleware_1.requireAuth);
// Admin routes first (to avoid conflict with /:id)
exports.discountsRouter.get("/admin/offers", auth_middleware_1.requireAdmin, discounts_controller_1.adminListOffers);
exports.discountsRouter.post("/admin/offers", auth_middleware_1.requireAdmin, discounts_controller_1.adminCreateOffer);
exports.discountsRouter.get("/admin/offers/:id", auth_middleware_1.requireAdmin, discounts_controller_1.adminGetOfferById);
exports.discountsRouter.put("/admin/offers/:id", auth_middleware_1.requireAdmin, discounts_controller_1.adminUpdateOffer);
// User routes
exports.discountsRouter.get("/", discounts_controller_1.listOffersForUser);
exports.discountsRouter.get("/nearby", discounts_controller_1.listNearbyOffers);
exports.discountsRouter.get("/:id", discounts_controller_1.getOfferDetails);
exports.discountsRouter.post("/:id/redeem", discounts_controller_1.redeemOffer);
