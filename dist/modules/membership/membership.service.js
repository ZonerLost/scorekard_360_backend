"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.membershipService = void 0;
const membership_model_1 = require("./membership.model");
const user_model_1 = require("../user/user.model");
const AppError_1 = require("../../utils/AppError");
exports.membershipService = {
    async getActivePlans() {
        return membership_model_1.MembershipPlan.find({ isActive: true }).sort({ priceMonthly: 1 });
    },
    async getAllPlans() {
        return membership_model_1.MembershipPlan.find().sort({ priceMonthly: 1 });
    },
    async createPlan(payload) {
        return membership_model_1.MembershipPlan.create({
            ...payload,
            currency: payload.currency || "USD",
            isActive: true,
        });
    },
    async updatePlan(id, updates) {
        return membership_model_1.MembershipPlan.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        });
    },
    async findPlanByKey(key) {
        const plan = await membership_model_1.MembershipPlan.findOne({ key, isActive: true });
        if (!plan) {
            throw new AppError_1.AppError("Membership plan not found or inactive", 404);
        }
        return plan;
    },
    async subscribeUserToPlan(userId, planKey) {
        const plan = await this.findPlanByKey(planKey);
        // Optional: expire previous active subscriptions
        await membership_model_1.Subscription.updateMany({ user: userId, status: "active" }, { status: "expired" });
        // Update user tier
        await user_model_1.User.findByIdAndUpdate(userId, { membershipTier: plan.key }, { new: true, runValidators: true });
        // Create new subscription record (manual for now)
        const subscription = await membership_model_1.Subscription.create({
            user: userId,
            plan: plan._id,
            status: "active",
            provider: "manual",
            startedAt: new Date(),
        });
        return subscription;
    },
    async getUserMembership(userId) {
        const latestSub = await membership_model_1.Subscription.findOne({ user: userId })
            .sort({ createdAt: -1 })
            .populate("plan");
        const user = await user_model_1.User.findById(userId).select("membershipTier fullName email");
        return {
            user,
            latestSubscription: latestSub,
        };
    },
};
