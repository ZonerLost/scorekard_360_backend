"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.brokerService = void 0;
const mongoose_1 = require("mongoose");
const broker_model_1 = require("./broker.model");
const AppError_1 = require("../../utils/AppError");
const user_model_1 = require("../user/user.model");
const REFERRAL_ACTIVATION_AMOUNT = 30;
function generateRandomCode(length = 8) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "SSL-";
    for (let i = 0; i < length; i++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
}
async function generateUniqueBrokerCode() {
    // simple retry loop
    for (let i = 0; i < 10; i++) {
        const code = generateRandomCode();
        const exists = await broker_model_1.BrokerProfile.exists({ brokerCode: code });
        if (!exists)
            return code;
    }
    throw new AppError_1.AppError("Failed to generate unique broker code", 500);
}
exports.brokerService = {
    async applyAsBroker(userId, notes) {
        const existing = await broker_model_1.BrokerProfile.findOne({ user: userId });
        if (existing) {
            // If already broker, just return profile (UI can handle status)
            return existing;
        }
        const user = await user_model_1.User.findById(userId);
        if (!user) {
            throw new AppError_1.AppError("User not found", 404);
        }
        const brokerCode = await generateUniqueBrokerCode();
        const profile = await broker_model_1.BrokerProfile.create({
            user: userId,
            brokerCode,
            status: "pending",
            notes,
        });
        return profile;
    },
    async getBrokerProfileByUser(userId) {
        return broker_model_1.BrokerProfile.findOne({ user: userId }).populate("user", "fullName email membershipTier");
    },
    async getBrokerDashboard(userId) {
        const profile = await broker_model_1.BrokerProfile.findOne({ user: userId }).populate("user", "fullName email membershipTier");
        if (!profile) {
            throw new AppError_1.AppError("You are not registered as a broker", 404);
        }
        const referralsCount = await broker_model_1.BrokerReferral.countDocuments({
            broker: profile._id,
        });
        const referrals = await broker_model_1.BrokerReferral.find({ broker: profile._id })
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
    async getBrokerReferrals(userId, page = 1, limit = 20) {
        const profile = await broker_model_1.BrokerProfile.findOne({ user: userId });
        if (!profile) {
            throw new AppError_1.AppError("You are not registered as a broker", 404);
        }
        const [items, total] = await Promise.all([
            broker_model_1.BrokerReferral.find({ broker: profile._id })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate("referredUser", "fullName email membershipTier createdAt"),
            broker_model_1.BrokerReferral.countDocuments({ broker: profile._id }),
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
    async handleReferralOnSignup(brokerCode, newUserId) {
        const brokerProfile = await broker_model_1.BrokerProfile.findOne({
            brokerCode,
            status: { $in: ["approved", "pending"] }, // or just "approved"
        });
        if (!brokerProfile) {
            // invalid / unknown code: just ignore (or throw if you want)
            return null;
        }
        const exists = await broker_model_1.BrokerReferral.findOne({
            broker: brokerProfile._id,
            referredUser: new mongoose_1.Types.ObjectId(newUserId),
        });
        if (exists)
            return null;
        await broker_model_1.BrokerReferral.create({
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
    async adminListBrokers(page = 1, limit = 20, status) {
        const query = {};
        if (status)
            query.status = status;
        const [items, total] = await Promise.all([
            broker_model_1.BrokerProfile.find(query)
                .populate("user", "fullName email membershipTier")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            broker_model_1.BrokerProfile.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async adminGetBrokerById(id) {
        return broker_model_1.BrokerProfile.findById(id).populate("user", "fullName email membershipTier");
    },
    async adminUpdateBrokerStatus(id, status) {
        const broker = await broker_model_1.BrokerProfile.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }).populate("user", "fullName email membershipTier");
        if (!broker) {
            throw new AppError_1.AppError("Broker not found", 404);
        }
        return broker;
    },
};
