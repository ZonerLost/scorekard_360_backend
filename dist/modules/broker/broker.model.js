"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrokerReferral = exports.BrokerProfile = void 0;
const mongoose_1 = require("mongoose");
const brokerProfileSchema = new mongoose_1.Schema({
    user: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
    },
    brokerCode: { type: String, required: true, unique: true, index: true },
    status: {
        type: String,
        enum: ["pending", "approved", "suspended"],
        default: "pending",
    },
    totalEarnings: { type: Number, default: 0 },
    availableBalance: { type: Number, default: 0 },
    totalReferrals: { type: Number, default: 0 },
    notes: { type: String },
}, { timestamps: true });
exports.BrokerProfile = (0, mongoose_1.model)("BrokerProfile", brokerProfileSchema);
const brokerReferralSchema = new mongoose_1.Schema({
    broker: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "BrokerProfile",
        required: true,
    },
    referredUser: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, default: 30 },
    status: {
        type: String,
        enum: ["pending", "earned", "paid"],
        default: "earned", // assume auto-earned on activation
    },
}, { timestamps: true });
brokerReferralSchema.index({ broker: 1, referredUser: 1 }, { unique: true });
exports.BrokerReferral = (0, mongoose_1.model)("BrokerReferral", brokerReferralSchema);
