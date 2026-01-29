"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUpdatePlan = exports.adminCreatePlan = exports.adminGetPlans = exports.subscribeToPlan = exports.getMyMembership = exports.getPlans = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const membership_service_1 = require("./membership.service");
// PUBLIC – list active plans
exports.getPlans = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const plans = await membership_service_1.membershipService.getActivePlans();
    res.json((0, apiResponse_1.successResponse)(plans, "Membership plans fetched"));
});
// AUTH – get my membership info
exports.getMyMembership = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const data = await membership_service_1.membershipService.getUserMembership(req.user.id);
    res.json((0, apiResponse_1.successResponse)(data, "Membership info fetched"));
});
// AUTH – subscribe (manual for now)
exports.subscribeToPlan = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { planKey } = req.body;
    if (!planKey || !["free", "paid", "vip"].includes(planKey)) {
        throw new AppError_1.AppError("Invalid or missing planKey", 400);
    }
    if (planKey === "free") {
        await membership_service_1.membershipService.subscribeUserToPlan(req.user.id, "free");
        const data = await membership_service_1.membershipService.getUserMembership(req.user.id);
        return res.status(201).json((0, apiResponse_1.successResponse)(data, "Subscription updated"));
    }
    const session = await membership_service_1.membershipService.createStripeCheckoutSession(req.user.id, planKey);
    return res.status(200).json((0, apiResponse_1.successResponse)({ checkoutUrl: session.url, sessionId: session.id }, "Checkout session created"));
});
// ADMIN – list all plans
exports.adminGetPlans = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const plans = await membership_service_1.membershipService.getAllPlans();
    res.json((0, apiResponse_1.successResponse)(plans, "Admin: all membership plans fetched"));
});
// ADMIN – create plan
exports.adminCreatePlan = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { name, key, priceMonthly, currency, billingInterval, description, benefits, stripeProductId, stripePriceId, } = req.body;
    if (!name || !key || priceMonthly === undefined) {
        throw new AppError_1.AppError("name, key and priceMonthly are required", 400);
    }
    const plan = await membership_service_1.membershipService.createPlan({
        name,
        key,
        priceMonthly,
        currency,
        billingInterval,
        description,
        benefits,
        stripeProductId,
        stripePriceId,
    });
    res.status(201).json((0, apiResponse_1.successResponse)(plan, "Membership plan created"));
});
// ADMIN – update plan
exports.adminUpdatePlan = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const planId = req.params.id;
    const updates = req.body;
    const plan = await membership_service_1.membershipService.updatePlan(planId, updates);
    if (!plan) {
        throw new AppError_1.AppError("Plan not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(plan, "Membership plan updated"));
});
