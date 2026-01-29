"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripeWebhookHandler = void 0;
const stripe_1 = require("../../config/stripe");
const env_1 = require("../../config/env");
const membership_service_1 = require("./membership.service");
const stripeWebhookHandler = async (req, res) => {
    const sig = req.headers["stripe-signature"];
    if (!sig)
        return res.status(400).send("Missing stripe-signature");
    let event;
    try {
        // IMPORTANT: req.body is RAW Buffer
        event = stripe_1.stripe.webhooks.constructEvent(req.body, sig, env_1.env.STRIPE_WEBHOOK_SECRET);
    }
    catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    try {
        if (event.type === "checkout.session.completed") {
            const session = event.data.object;
            const userId = session.metadata?.userId;
            const planKey = session.metadata?.planKey;
            const subscriptionId = session.subscription;
            if (userId && planKey && subscriptionId) {
                const stripeSub = await stripe_1.stripe.subscriptions.retrieve(subscriptionId);
                await membership_service_1.membershipService.upsertStripeSubscriptionFromStripe(userId, planKey, stripeSub);
            }
        }
        // For now ignore other events (optional later)
        return res.json({ received: true });
    }
    catch (e) {
        return res.status(500).send(`Webhook handler failed: ${e.message}`);
    }
};
exports.stripeWebhookHandler = stripeWebhookHandler;
