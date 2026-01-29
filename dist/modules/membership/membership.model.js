"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Subscription = exports.MembershipPlan = void 0;
const mongoose_1 = require("mongoose");
const membershipPlanSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    key: {
        type: String,
        enum: ["free", "paid", "vip"],
        required: true,
        unique: true,
    },
    stripeProductId: { type: String },
    stripePriceId: { type: String },
    priceMonthly: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "USD" },
    billingInterval: { type: String, enum: ["month", "year"], default: "month" },
    description: { type: String },
    benefits: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.MembershipPlan = (0, mongoose_1.model)("MembershipPlan", membershipPlanSchema);
const subscriptionSchema = new mongoose_1.Schema({
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    plan: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "MembershipPlan",
        required: true,
    },
    status: {
        type: String,
        enum: ["active", "canceled", "expired"],
        default: "active",
    },
    startedAt: { type: Date, default: Date.now },
    validUntil: { type: Date },
    provider: {
        type: String,
        enum: ["manual", "stripe", "ptm"],
        default: "manual",
    },
    providerSubscriptionId: { type: String },
}, { timestamps: true });
exports.Subscription = (0, mongoose_1.model)("Subscription", subscriptionSchema);
