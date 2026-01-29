"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Notification = void 0;
const mongoose_1 = require("mongoose");
const notificationSchema = new mongoose_1.Schema({
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    type: {
        type: String,
        enum: ["system", "membership", "broker", "event", "discount", "coaching"],
        default: "system",
        index: true,
    },
    level: {
        type: String,
        enum: ["info", "success", "warning", "error"],
        default: "info",
        index: true,
    },
    data: { type: mongoose_1.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
    // Optional: prevent duplicates (unique per user when set)
    dedupeKey: { type: String, default: null, trim: true },
    // Optional: auto-expire with TTL (if set)
    expiresAt: { type: Date, default: null },
}, { timestamps: true });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
exports.Notification = (0, mongoose_1.model)("Notification", notificationSchema);
