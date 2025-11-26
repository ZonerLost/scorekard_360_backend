import {
  MembershipPlan,
  Subscription,
  ISubscription,
} from "./membership.model";
import { User } from "../user/user.model";
import { AppError } from "../../utils/AppError";
import type { MembershipTier } from "../user/user.model";
import type {
  AdminCreatePlanInput,
  AdminUpdatePlanInput,
} from "./membership.types";

export const membershipService = {
  async getActivePlans() {
    return MembershipPlan.find({ isActive: true }).sort({ priceMonthly: 1 });
  },

  async getAllPlans() {
    return MembershipPlan.find().sort({ priceMonthly: 1 });
  },

  async createPlan(payload: AdminCreatePlanInput) {
    return MembershipPlan.create({
      ...payload,
      currency: payload.currency || "USD",
      isActive: true,
    });
  },

  async updatePlan(
    id: string,
    updates: AdminUpdatePlanInput
  ) {
    return MembershipPlan.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
  },

  async findPlanByKey(key: MembershipTier) {
    const plan = await MembershipPlan.findOne({ key, isActive: true });
    if (!plan) {
      throw new AppError("Membership plan not found or inactive", 404);
    }
    return plan;
  },

  async subscribeUserToPlan(
    userId: string,
    planKey: MembershipTier
  ): Promise<ISubscription> {
    const plan = await this.findPlanByKey(planKey);

    // Optional: expire previous active subscriptions
    await Subscription.updateMany(
      { user: userId, status: "active" },
      { status: "expired" }
    );

    // Update user tier
    await User.findByIdAndUpdate(
      userId,
      { membershipTier: plan.key },
      { new: true, runValidators: true }
    );

    // Create new subscription record (manual for now)
    const subscription = await Subscription.create({
      user: userId,
      plan: plan._id,
      status: "active",
      provider: "manual",
      startedAt: new Date(),
    });

    return subscription;
  },

  async getUserMembership(userId: string) {
    const latestSub = await Subscription.findOne({ user: userId })
      .sort({ createdAt: -1 })
      .populate("plan");

    const user = await User.findById(userId).select(
      "membershipTier fullName email"
    );

    return {
      user,
      latestSubscription: latestSub,
    };
  },
};
