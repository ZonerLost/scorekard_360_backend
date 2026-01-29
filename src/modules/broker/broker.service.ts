import { Types } from "mongoose";
import { BrokerProfile, BrokerReferral, IBrokerProfile } from "./broker.model";
import { AppError } from "../../utils/AppError";
import { User } from "../user/user.model";

const REFERRAL_ACTIVATION_AMOUNT = 30;

function generateRandomCode(length = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "SSL-";
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

async function generateUniqueBrokerCode(): Promise<string> {
  // simple retry loop
  for (let i = 0; i < 10; i++) {
    const code = generateRandomCode();
    const exists = await BrokerProfile.exists({ brokerCode: code });
    if (!exists) return code;
  }
  throw new AppError("Failed to generate unique broker code", 500);
}

export const brokerService = {
  async applyAsBroker(userId: string, notes?: string) {
    const existing = await BrokerProfile.findOne({ user: userId });

    if (existing) {
      // If already broker, just return profile (UI can handle status)
      return existing;
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const brokerCode = await generateUniqueBrokerCode();

    const profile = await BrokerProfile.create({
      user: userId,
      brokerCode,
      status: "pending",
      notes,
    });

    return profile;
  },

  async getBrokerProfileByUser(userId: string) {
    return BrokerProfile.findOne({ user: userId }).populate(
      "user",
      "fullName email membershipTier"
    );
  },

  async getBrokerDashboard(userId: string) {
    const profile = await BrokerProfile.findOne({ user: userId }).populate(
      "user",
      "fullName email membershipTier"
    );

    if (!profile) {
      throw new AppError("You are not registered as a broker", 404);
    }

    const referralsCount = await BrokerReferral.countDocuments({
      broker: profile._id,
    });

    const referrals = await BrokerReferral.find({ broker: profile._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("referredUser", "fullName email membershipTier createdAt");

    return {
      profile,
      summary: {
        totalReferrals: profile.totalReferrals,
        totalEarnings: profile.totalEarnings,
        availableBalance: profile.availableBalance,
        recordedReferrals: referralsCount,
      },
      recentReferrals: referrals,
    };
  },

  async getBrokerReferrals(userId: string, page = 1, limit = 20) {
    const profile = await BrokerProfile.findOne({ user: userId });
    if (!profile) {
      throw new AppError("You are not registered as a broker", 404);
    }

    const [items, total] = await Promise.all([
      BrokerReferral.find({ broker: profile._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("referredUser", "fullName email membershipTier createdAt"),
      BrokerReferral.countDocuments({ broker: profile._id }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  /**
   * Handle referral when a new user signs up with a brokerCode.
   * You will call this later from auth.register.
   */
  async handleReferralOnSignup(brokerCode: string, newUserId: string) {
    const brokerProfile = await BrokerProfile.findOne({
      brokerCode,
      status: { $in: ["approved", "pending"] }, // or just "approved"
    });

    if (!brokerProfile) {
      // invalid / unknown code: just ignore (or throw if you want)
      return null;
    }

    const exists = await BrokerReferral.findOne({
      broker: brokerProfile._id,
      referredUser: new Types.ObjectId(newUserId),
    });

    if (exists) return null;

    await BrokerReferral.create({
      broker: brokerProfile._id,
      referredUser: newUserId,
      amount: REFERRAL_ACTIVATION_AMOUNT,
      status: "earned",
    });

    // Update broker earnings
    brokerProfile.totalReferrals += 1;
    brokerProfile.totalEarnings += REFERRAL_ACTIVATION_AMOUNT;
    brokerProfile.availableBalance += REFERRAL_ACTIVATION_AMOUNT;
    await brokerProfile.save();

    return {
      brokerProfileId: brokerProfile._id.toString(),
      brokerUserId: brokerProfile.user.toString(),
      newUserId,
      amount: REFERRAL_ACTIVATION_AMOUNT,
      brokerCode,
    };
  },

  // ---- Admin-side helpers ----

  async adminListBrokers(page = 1, limit = 20, status?: string) {
    const query: Record<string, unknown> = {};
    if (status) query.status = status;

    const [items, total] = await Promise.all([
      BrokerProfile.find(query)
        .populate("user", "fullName email membershipTier")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      BrokerProfile.countDocuments(query),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async adminGetBrokerById(id: string) {
    return BrokerProfile.findById(id).populate(
      "user",
      "fullName email membershipTier"
    );
  },

  async adminUpdateBrokerStatus(
    id: string,
    status: "pending" | "approved" | "suspended"
  ) {
    const broker = await BrokerProfile.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).populate("user", "fullName email membershipTier");

    if (!broker) {
      throw new AppError("Broker not found", 404);
    }

    return broker;
  },
};
