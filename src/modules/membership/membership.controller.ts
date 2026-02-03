import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { successResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { membershipService } from "./membership.service";
import { notificationService } from "../notifications/notification.service";
import { singleParam } from "../../utils/express.utils";
import type { MembershipTier } from "../user/user.model";
import type {
  AdminCreatePlanInput,
  AdminUpdatePlanInput,
  SubscribeToPlanInput,
} from "./membership.types";

// PUBLIC – list active plans
export const getPlans = asyncHandler(async (_req, res: Response) => {
  const plans = await membershipService.getActivePlans();
  res.json(successResponse(plans, "Membership plans fetched"));
});

// AUTH – get my membership info
export const getMyMembership = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const data = await membershipService.getUserMembership(req.user.id);
    res.json(successResponse(data, "Membership info fetched"));
  }
);

// AUTH – subscribe (manual for now)
export const subscribeToPlan = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const { planKey } = req.body as SubscribeToPlanInput;
    if (!planKey || !["free", "paid", "vip"].includes(planKey)) {
      throw new AppError("Invalid or missing planKey", 400);
    }

    if (planKey === "free") {
      await membershipService.subscribeUserToPlan(req.user.id, "free");
      const data = await membershipService.getUserMembership(req.user.id);

      res.status(201).json(successResponse(data, "Subscription updated"));
      return;
    }

    const session = await membershipService.createStripeCheckoutSession(
      req.user.id,
      planKey
    );

    res.status(200).json(
      successResponse(
        { checkoutUrl: session.url, sessionId: session.id },
        "Checkout session created"
      )
    );

    const userId = req.user.id;
    setImmediate(() => {
      notificationService.fireAndForget(
        notificationService.notifyUser(
          userId,
          {
            type: "membership",
            level: "info",
            title: "Checkout started",
            message: "Complete checkout to activate your membership.",
            data: { planKey, sessionId: session.id },
            dedupeKey: `membership:checkout-started:${session.id}`,
          },
          { ignoreDuplicate: true }
        ),
        `membership:checkout-started:${session.id}`
      );
    });
    return;
  }
);

// ADMIN – list all plans
export const adminGetPlans = asyncHandler(async (_req, res: Response) => {
  const plans = await membershipService.getAllPlans();
  res.json(successResponse(plans, "Admin: all membership plans fetched"));
});

// ADMIN – create plan
export const adminCreatePlan = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      name,
      key,
      priceMonthly,
      currency,
      billingInterval,
      description,
      benefits,
      stripeProductId,
      stripePriceId,
    } = req.body as AdminCreatePlanInput;

    if (!name || !key || priceMonthly === undefined) {
      throw new AppError("name, key and priceMonthly are required", 400);
    }

    const plan = await membershipService.createPlan({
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

    res.status(201).json(successResponse(plan, "Membership plan created"));
  }
);

// ADMIN – update plan
export const adminUpdatePlan = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const planId = singleParam(req.params.id);
    const updates = req.body as AdminUpdatePlanInput;

    const plan = await membershipService.updatePlan(planId, updates);
    if (!plan) {
      throw new AppError("Plan not found", 404);
    }

    res.json(successResponse(plan, "Membership plan updated"));
  }
);
