"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscountRedemption = exports.DiscountOffer = void 0;
// src/modules/discounts/discounts.model.ts
const mongoose_1 = require("mongoose");
const locationSchema = new mongoose_1.Schema({
    type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true,
    },
    coordinates: {
        type: [Number],
        required: true,
    },
    address: { type: String },
    city: { type: String },
    country: { type: String },
}, { _id: false });
const discountOfferSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    merchantName: { type: String, required: true, trim: true },
    category: {
        type: String,
        enum: ["dining", "travel", "lifestyle", "shopping", "other"],
        required: true,
    },
    description: { type: String },
    terms: { type: String },
    code: { type: String },
    qrCodeUrl: { type: String },
    redemptionType: {
        type: String,
        enum: ["code", "qr", "link"],
        required: true,
        default: "code",
    },
    url: { type: String },
    accessTier: {
        type: String,
        enum: ["free", "paid", "vip"],
        default: "paid", // discount program is a core feature for paid+vip
        required: true,
    },
    source: {
        type: String,
        enum: ["ptm", "ssl"],
        default: "ptm",
        required: true,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    validFrom: { type: Date },
    validTo: { type: Date },
    locations: {
        type: [locationSchema],
        default: [],
    },
    tags: {
        type: [String],
        default: [],
    },
}, { timestamps: true });
discountOfferSchema.index({ category: 1 });
discountOfferSchema.index({ accessTier: 1 });
discountOfferSchema.index({ isActive: 1 });
// For "In My Area" locator
discountOfferSchema.index({ locations: "2dsphere" });
exports.DiscountOffer = (0, mongoose_1.model)("DiscountOffer", discountOfferSchema);
const discountRedemptionSchema = new mongoose_1.Schema({
    offer: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "DiscountOffer",
        required: true,
    },
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    redeemedAt: { type: Date, default: Date.now },
    channel: {
        type: String,
        enum: ["in-app"],
        default: "in-app",
    },
}, { timestamps: true });
discountRedemptionSchema.index({ offer: 1, user: 1, redeemedAt: -1 });
exports.DiscountRedemption = (0, mongoose_1.model)("DiscountRedemption", discountRedemptionSchema);
