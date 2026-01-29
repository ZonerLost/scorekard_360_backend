import { connectMongo } from "../db/mongoose";
import { logger } from "../config/logger";
import { MembershipPlan } from "../modules/membership/membership.model";
import { membershipService } from "../modules/membership/membership.service";

async function main() {
  await connectMongo();

  const plans = await MembershipPlan.find({
    key: { $in: ["paid", "vip"] },
    $or: [
      { stripePriceId: { $exists: false } },
      { stripePriceId: null },
      { stripePriceId: "" },
    ],
  });

  if (plans.length === 0) {
    logger.info("No paid/vip plans missing stripePriceId");
    process.exit(0);
  }

  logger.info(`Found ${plans.length} plan(s) to sync`);

  for (const plan of plans) {
    try {
      const updated = await membershipService.syncPlanToStripe(
        plan._id.toString()
      );

      logger.info(
        `Synced plan ${updated.key} (${updated._id.toString()}): product=${updated.stripeProductId} price=${updated.stripePriceId}`
      );
    } catch (err) {
      logger.error(`Failed to sync plan ${plan._id.toString()}`, err);
    }
  }

  process.exit(0);
}

main().catch((err) => {
  logger.error("Failed to sync plans to Stripe", err);
  process.exit(1);
});

