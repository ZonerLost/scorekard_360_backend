"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingRouter = void 0;
const express_1 = require("express");
const env_1 = require("../config/env");
const stripe_1 = require("../config/stripe");
const membership_service_1 = require("../modules/membership/membership.service");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
exports.billingRouter = (0, express_1.Router)();
exports.billingRouter.get("/billing/success", (req, res) => {
    const sessionId = typeof req.query.session_id === "string" ? req.query.session_id : undefined;
    const supportEmail = process.env.SUPPORT_EMAIL?.trim() || undefined;
    const brandName = "G_fort";
    return res.render("billing-success", {
        title: "Subscription Successful",
        sessionId,
        supportEmail,
        brandName,
        appUrl: env_1.env.APP_URL,
    });
});
exports.billingRouter.get("/billing/cancel", (_req, res) => {
    const brandName = "G_fort";
    return res.render("billing-cancel", {
        title: "Billing canceled",
        brandName,
        appUrl: env_1.env.APP_URL,
    });
});
exports.billingRouter.get("/billing/status", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const sessionId = typeof req.query.session_id === "string" ? req.query.session_id : "";
    if (!sessionId) {
        throw new AppError_1.AppError("Missing session_id", 400);
    }
    let session;
    try {
        session = await stripe_1.stripe.checkout.sessions.retrieve(sessionId);
    }
    catch {
        throw new AppError_1.AppError("Invalid session_id", 400);
    }
    const userId = session.metadata?.userId;
    const planKey = session.metadata?.planKey;
    if (!userId) {
        throw new AppError_1.AppError("Missing userId on checkout session metadata", 400);
    }
    const data = await membership_service_1.membershipService.getUserMembership(userId);
    const planLabel = planKey === "vip"
        ? "VIP Annual"
        : planKey === "paid"
            ? "Paid Membership"
            : planKey === "free"
                ? "Free"
                : "Membership";
    res.json({
        tier: data.user?.membershipTier,
        latestSubscriptionStatus: data.latestSubscription?.status,
        provider: data.latestSubscription?.provider,
        planKey,
        planLabel,
        checkoutPaymentStatus: session.payment_status,
        checkoutStatus: session.status,
    });
}));
