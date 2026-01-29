import Stripe from "stripe";
import {
  MembershipPlan,
  Subscription,
  ISubscription,
  IMembershipPlan,
} from "./membership.model";
import { User } from "../user/user.model";
import { AppError } from "../../utils/AppError";
import { env } from "../../config/env";
import { stripe } from "../../config/stripe";
import type { MembershipTier } from "../user/user.model";
import type {
  AdminCreatePlanInput,
  AdminUpdatePlanInput,
} from "./membership.types";

function priceMonthlyToCents(priceMonthly: number) {
  return Math.round(Number(priceMonthly) * 100);
}

export const membershipService = {
  async getActivePlans() {
    return MembershipPlan.find({ isActive: true }).sort({ priceMonthly: 1 });
  },

  async getAllPlans() {
    return MembershipPlan.find().sort({ priceMonthly: 1 });
  },

  async createPlan(payload: AdminCreatePlanInput) {
    const createdPlan = await MembershipPlan.create({
      ...payload,
      currency: payload.currency || "USD",
      isActive: true,
    });

    if (createdPlan.key === "free") {
      return createdPlan;
    }

    return this.syncPlanToStripe(createdPlan._id.toString());
  },

  async updatePlan(
    id: string,
    updates: AdminUpdatePlanInput
  ) {
    const planBefore = await MembershipPlan.findById(id);
    if (!planBefore) {
      return null;
    }

    const planAfter = await MembershipPlan.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!planAfter) {
      return null;
    }

    if (planAfter.key !== "free") {
      const nameChanged = planBefore.name !== planAfter.name;
      const descriptionChanged = planBefore.description !== planAfter.description;

      if (nameChanged || descriptionChanged) {
        const stripeProductId = await this.ensureStripeProductForPlan(planAfter);
        await stripe.products.update(stripeProductId, {
          name: planAfter.name,
          description: planAfter.description || undefined,
        });
      }

      await this.resyncStripePriceIfNeeded(planBefore, planAfter);

      if (!planAfter.stripePriceId) {
        return this.syncPlanToStripe(planAfter._id.toString());
      }
    }

    return planAfter;
  },

  async ensureStripeProductForPlan(plan: IMembershipPlan): Promise<string> {
    if (plan.stripeProductId) {
      return plan.stripeProductId;
    }

    if (plan.stripePriceId) {
      try {
        const price = await stripe.prices.retrieve(plan.stripePriceId);
        const productId =
          typeof price.product === "string" ? price.product : price.product?.id;

        if (productId) {
          plan.stripeProductId = productId;
          await plan.save();
          return productId;
        }
      } catch {
        // ignore and fall back to creating a product
      }
    }

    const product = await stripe.products.create({
      name: plan.name,
      description: plan.description || undefined,
      metadata: { planId: String(plan._id), planKey: plan.key },
    });

    plan.stripeProductId = product.id;
    await plan.save();

    return product.id;
  },

  async createStripeRecurringPrice(
    plan: IMembershipPlan,
    stripeProductId: string
  ): Promise<string> {
    const unitAmount = priceMonthlyToCents(plan.priceMonthly);
    const currency = plan.currency.toLowerCase();
    const interval: Stripe.PriceCreateParams.Recurring.Interval =
      plan.billingInterval === "year" ? "year" : "month";

    const price = await stripe.prices.create({
      product: stripeProductId,
      unit_amount: unitAmount,
      currency,
      recurring: { interval },
      metadata: { planId: String(plan._id), planKey: plan.key },
    });

    return price.id;
  },

  async syncPlanToStripe(planId: string): Promise<IMembershipPlan> {
    const plan = await MembershipPlan.findById(planId);
    if (!plan) {
      throw new AppError("Plan not found", 404);
    }

    if (plan.key === "free") {
      return plan;
    }

    const stripeProductId = await this.ensureStripeProductForPlan(plan);

    if (!plan.stripePriceId) {
      const stripePriceId = await this.createStripeRecurringPrice(
        plan,
        stripeProductId
      );
      plan.stripePriceId = stripePriceId;
      await plan.save();
    }

    return plan;
  },

  async resyncStripePriceIfNeeded(
    planBefore: IMembershipPlan,
    planAfter: IMembershipPlan
  ): Promise<void> {
    if (planAfter.key === "free") {
      return;
    }

    const beforeCurrency = planBefore.currency?.toLowerCase();
    const afterCurrency = planAfter.currency?.toLowerCase();
    const beforeInterval = planBefore.billingInterval || "month";
    const afterInterval = planAfter.billingInterval || "month";

    const priceChanged = planBefore.priceMonthly !== planAfter.priceMonthly;
    const currencyChanged = beforeCurrency !== afterCurrency;
    const intervalChanged = beforeInterval !== afterInterval;

    if (!priceChanged && !currencyChanged && !intervalChanged) {
      return;
    }

    const stripeProductId = await this.ensureStripeProductForPlan(planAfter);
    const stripePriceId = await this.createStripeRecurringPrice(
      planAfter,
      stripeProductId
    );

    planAfter.stripePriceId = stripePriceId;
    await planAfter.save();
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

  async ensureStripeCustomer(userId: string): Promise<string> {
    const user = await User.findById(userId).select(
      "email fullName stripeCustomerId"
    );
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.stripeCustomerId) {
      return user.stripeCustomerId;
    }

    const customer = await stripe.customers.create({
      email: user.email,
      name: user.fullName,
      metadata: { userId },
    });

    user.stripeCustomerId = customer.id;
    await user.save();

    return customer.id;
  },

  async createStripeCheckoutSession(userId: string, planKey: MembershipTier) {
    const plan = await MembershipPlan.findOne({ key: planKey, isActive: true });
    if (!plan) {
      throw new AppError("Membership plan not found or inactive", 404);
    }

    if (!plan.stripePriceId) {
      throw new AppError("Stripe price not configured for this plan", 400);
    }

    const customerId = await this.ensureStripeCustomer(userId);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      success_url: `${env.API_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.API_URL}/billing/cancel`,
      metadata: { userId, planKey },
    });

    return session;
  },

  async upsertStripeSubscriptionFromStripe(
    userId: string,
    planKey: MembershipTier,
    stripeSub: Stripe.Subscription
  ) {
    const plan = await MembershipPlan.findOne({ key: planKey });
    if (!plan) {
      throw new AppError("Membership plan not found", 404);
    }

    await Subscription.updateMany(
      { user: userId, status: "active" },
      { status: "expired" }
    );

    await User.findByIdAndUpdate(
      userId,
      { membershipTier: plan.key },
      { new: true, runValidators: true }
    );

    const currentPeriodEnd =
      (stripeSub as any).current_period_end ??
      stripeSub.items?.data?.[0]?.current_period_end;

    const validUntil =
      typeof currentPeriodEnd === "number"
        ? new Date(currentPeriodEnd * 1000)
        : undefined;

    return Subscription.findOneAndUpdate(
      { provider: "stripe", providerSubscriptionId: stripeSub.id },
      {
        user: userId,
        plan: plan._id,
        status: stripeSub.status === "active" ? "active" : "canceled",
        provider: "stripe",
        providerSubscriptionId: stripeSub.id,
        startedAt: new Date(stripeSub.start_date * 1000),
        validUntil,
      },
      { upsert: true, new: true, runValidators: true }
    );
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
