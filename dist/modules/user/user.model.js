"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const mongoose_1 = require("mongoose");
const LinkedAccountSchema = new mongoose_1.Schema({
    provider: {
        type: String,
        enum: ["google", "facebook", "apple"],
        required: true,
    },
    providerId: { type: String, required: true },
    email: { type: String },
    linkedAt: { type: Date, default: Date.now },
}, { _id: false });
const userSchema = new mongoose_1.Schema({
    fullName: { type: String, trim: true },
    email: {
        type: String,
        unique: true,
        required: true,
        lowercase: true,
        trim: true,
    },
    phone: { type: String, trim: true },
    username: {
        type: String,
        unique: true,
        required: true,
        lowercase: true,
        trim: true,
    },
    password: { type: String, required: true },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    dateOfBirth: { type: Date },
    role: {
        type: String,
        enum: ["user", "broker", "admin"],
        default: "user",
    },
    membershipTier: {
        type: String,
        enum: ["free", "paid", "vip"],
        default: "free",
    },
    stripeCustomerId: { type: String, index: true },
    // New fields
    avatarUrl: { type: String },
    theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "light",
    },
    language: { type: String, default: "en-US" },
    linkedAccounts: { type: [LinkedAccountSchema], default: [] },
    status: {
        type: String,
        enum: ["active", "deactivated"],
        default: "active",
    },
}, { timestamps: true });
exports.User = (0, mongoose_1.model)("User", userSchema);
