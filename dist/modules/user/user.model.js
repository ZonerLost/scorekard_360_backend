"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const mongoose_1 = require("mongoose");
const userSchema = new mongoose_1.Schema({
    fullName: { type: String, required: true, trim: true },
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
    dateOfBirth: { type: Date, required: true },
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
}, { timestamps: true });
exports.User = (0, mongoose_1.model)("User", userSchema);
