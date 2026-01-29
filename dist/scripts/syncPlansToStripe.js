"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("../db/mongoose");
const logger_1 = require("../config/logger");
const membership_model_1 = require("../modules/membership/membership.model");
const membership_service_1 = require("../modules/membership/membership.service");
async function main() {
    await (0, mongoose_1.connectMongo)();
    const plans = await membership_model_1.MembershipPlan.find({
        key: { $in: ["paid", "vip"] },
        $or: [
            { stripePriceId: { $exists: false } },
            { stripePriceId: null },
            { stripePriceId: "" },
        ],
    });
    if (plans.length === 0) {
        logger_1.logger.info("No paid/vip plans missing stripePriceId");
        process.exit(0);
    }
    logger_1.logger.info(`Found ${plans.length} plan(s) to sync`);
    for (const plan of plans) {
        try {
            const updated = await membership_service_1.membershipService.syncPlanToStripe(plan._id.toString());
            logger_1.logger.info(`Synced plan ${updated.key} (${updated._id.toString()}): product=${updated.stripeProductId} price=${updated.stripePriceId}`);
        }
        catch (err) {
            logger_1.logger.error(`Failed to sync plan ${plan._id.toString()}`, err);
        }
    }
    process.exit(0);
}
main().catch((err) => {
    logger_1.logger.error("Failed to sync plans to Stripe", err);
    process.exit(1);
});
