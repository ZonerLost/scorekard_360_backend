import { Router } from "express";
import { env } from "../config/env";
import { stripe } from "../config/stripe";
import { membershipService } from "../modules/membership/membership.service";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";

export const billingRouter = Router();

billingRouter.get("/billing/success", (req, res) => {
  const sessionId =
    typeof req.query.session_id === "string" ? req.query.session_id : undefined;

  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || undefined;
  const brandName = "G_fort";

  return res.render("billing-success", {
    title: "Subscription Successful",
    sessionId,
    supportEmail,
    brandName,
    appUrl: env.APP_URL,
  });
});

billingRouter.get("/billing/cancel", (_req, res) => {
  const brandName = "G_fort";
  return res.render("billing-cancel", {
    title: "Billing canceled",
    brandName,
    appUrl: env.APP_URL,
  });
});

billingRouter.get(
  "/billing/status",
  asyncHandler(async (req, res) => {
    const sessionId =
      typeof req.query.session_id === "string" ? req.query.session_id : "";
    if (!sessionId) {
      throw new AppError("Missing session_id", 400);
    }

    let session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch {
      throw new AppError("Invalid session_id", 400);
    }

    const userId = session.metadata?.userId;
    const planKey = session.metadata?.planKey;

    if (!userId) {
      throw new AppError("Missing userId on checkout session metadata", 400);
    }

    const data = await membershipService.getUserMembership(userId);

    const planLabel =
      planKey === "vip"
        ? "VIP Annual"
        : planKey === "paid"
          ? "Paid Membership"
          : planKey === "free"
            ? "Free"
            : "Membership";

    res.json({
      tier: (data.user as any)?.membershipTier,
      latestSubscriptionStatus: data.latestSubscription?.status,
      provider: data.latestSubscription?.provider,
      planKey,
      planLabel,
      checkoutPaymentStatus: session.payment_status,
      checkoutStatus: session.status,
    });
  })
);
