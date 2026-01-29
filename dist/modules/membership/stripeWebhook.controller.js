"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripeWebhookHandler = void 0;
const stripe_1 = require("../../config/stripe");
const env_1 = require("../../config/env");
const membership_service_1 = require("./membership.service");
const membership_model_1 = require("./membership.model");
const notification_service_1 = require("../notifications/notification.service");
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
                setImmediate(() => {
                    const stripeSubId = stripeSub.id;
                    notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
                        type: "membership",
                        level: "success",
                        title: "Payment successful",
                        message: "Your membership is now active.",
                        data: { planKey, stripeSubscriptionId: stripeSubId },
                        dedupeKey: `membership:payment-success:${stripeSubId}`,
                    }, { ignoreDuplicate: true }), `membership:payment-success:${stripeSubId}`);
                    notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
                        type: "membership",
                        level: "info",
                        title: "New subscription activated",
                        message: `Subscription activated • plan: ${String(planKey)} • userId: ${userId}`,
                        data: { userId, planKey, stripeSubscriptionId: stripeSubId },
                        dedupeKey: `admin:subscription-activated:${stripeSubId}`,
                    }), `admin:subscription-activated:${stripeSubId}`);
                });
            }
        }
        else if (event.type === "customer.subscription.deleted") {
            const stripeSub = event.data.object;
            const localSub = await membership_model_1.Subscription.findOne({
                provider: "stripe",
                providerSubscriptionId: stripeSub.id,
            }).populate("plan");
            const userId = localSub ? localSub.user.toString() : null;
            const planField = localSub ? localSub.plan : undefined;
            const planKey = planField &&
                typeof planField === "object" &&
                planField !== null &&
                "key" in planField
                ? String(planField.key)
                : null;
            if (userId && planKey) {
                await membership_service_1.membershipService.upsertStripeSubscriptionFromStripe(userId, planKey, stripeSub);
                setImmediate(() => {
                    const stripeSubId = stripeSub.id;
                    notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
                        type: "membership",
                        level: "warning",
                        title: "Subscription ended",
                        message: "Your subscription has ended.",
                        data: { planKey, stripeSubscriptionId: stripeSubId },
                        dedupeKey: `membership:subscription-ended:${stripeSubId}`,
                    }, { ignoreDuplicate: true }), `membership:subscription-ended:${stripeSubId}`);
                    notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
                        type: "membership",
                        level: "warning",
                        title: "Subscription canceled",
                        message: `Subscription canceled • plan: ${planKey} • userId: ${userId}`,
                        data: { userId, planKey, stripeSubscriptionId: stripeSubId },
                        dedupeKey: `admin:subscription-canceled:${stripeSubId}`,
                    }), `admin:subscription-canceled:${stripeSubId}`);
                });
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
