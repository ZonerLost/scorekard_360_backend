import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../../config/stripe";
import { env } from "../../config/env";
import { membershipService } from "./membership.service";
import { Subscription } from "./membership.model";
import { notificationService } from "../notifications/notification.service";

export const stripeWebhookHandler = async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"];
  if (!sig) return res.status(400).send("Missing stripe-signature");

  let event: Stripe.Event;
  try {
    // IMPORTANT: req.body is RAW Buffer
    event = stripe.webhooks.constructEvent(
      req.body,
      sig as string,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      const userId = session.metadata?.userId;
      const planKey = session.metadata?.planKey as any;
      const subscriptionId = session.subscription as string | null;

      if (userId && planKey && subscriptionId) {
        const stripeSub = await stripe.subscriptions.retrieve(subscriptionId);
        await membershipService.upsertStripeSubscriptionFromStripe(
          userId,
          planKey,
          stripeSub
        );

        setImmediate(() => {
          const stripeSubId = stripeSub.id;
          notificationService.fireAndForget(
            notificationService.notifyUser(
              userId,
              {
                type: "membership",
                level: "success",
                title: "Payment successful",
                message: "Your membership is now active.",
                data: { planKey, stripeSubscriptionId: stripeSubId },
                dedupeKey: `membership:payment-success:${stripeSubId}`,
              },
              { ignoreDuplicate: true }
            ),
            `membership:payment-success:${stripeSubId}`
          );

          notificationService.fireAndForget(
            notificationService.notifyAdmins({
              type: "membership",
              level: "info",
              title: "New subscription activated",
              message: `Subscription activated • plan: ${String(planKey)} • userId: ${userId}`,
              data: { userId, planKey, stripeSubscriptionId: stripeSubId },
              dedupeKey: `admin:subscription-activated:${stripeSubId}`,
            }),
            `admin:subscription-activated:${stripeSubId}`
          );
        });
      }
    } else if (event.type === "customer.subscription.deleted") {
      const stripeSub = event.data.object as Stripe.Subscription;

      const localSub = await Subscription.findOne({
        provider: "stripe",
        providerSubscriptionId: stripeSub.id,
      }).populate("plan");

      const userId = localSub ? localSub.user.toString() : null;
      const planField = localSub ? (localSub as unknown as { plan?: unknown }).plan : undefined;
      const planKey =
        planField &&
        typeof planField === "object" &&
        planField !== null &&
        "key" in planField
          ? String((planField as Record<string, unknown>).key)
          : null;

      if (userId && planKey) {
        await membershipService.upsertStripeSubscriptionFromStripe(
          userId,
          planKey as any,
          stripeSub
        );

        setImmediate(() => {
          const stripeSubId = stripeSub.id;
          notificationService.fireAndForget(
            notificationService.notifyUser(
              userId,
              {
                type: "membership",
                level: "warning",
                title: "Subscription ended",
                message: "Your subscription has ended.",
                data: { planKey, stripeSubscriptionId: stripeSubId },
                dedupeKey: `membership:subscription-ended:${stripeSubId}`,
              },
              { ignoreDuplicate: true }
            ),
            `membership:subscription-ended:${stripeSubId}`
          );

          notificationService.fireAndForget(
            notificationService.notifyAdmins({
              type: "membership",
              level: "warning",
              title: "Subscription canceled",
              message: `Subscription canceled • plan: ${planKey} • userId: ${userId}`,
              data: { userId, planKey, stripeSubscriptionId: stripeSubId },
              dedupeKey: `admin:subscription-canceled:${stripeSubId}`,
            }),
            `admin:subscription-canceled:${stripeSubId}`
          );
        });
      }
    }

    // For now ignore other events (optional later)
    return res.json({ received: true });
  } catch (e: any) {
    return res.status(500).send(`Webhook handler failed: ${e.message}`);
  }
};
