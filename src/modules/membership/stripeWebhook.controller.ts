import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../../config/stripe";
import { env } from "../../config/env";
import { membershipService } from "./membership.service";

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
      }
    }

    // For now ignore other events (optional later)
    return res.json({ received: true });
  } catch (e: any) {
    return res.status(500).send(`Webhook handler failed: ${e.message}`);
  }
};

