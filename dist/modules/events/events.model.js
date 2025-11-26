"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventRsvp = exports.Event = void 0;
const mongoose_1 = require("mongoose");
const eventSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String },
    location: { type: String, required: true },
    isOnline: { type: Boolean, default: false },
    joinLink: { type: String },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    type: {
        type: String,
        enum: ["luxury", "business", "retreat", "networking", "other"],
        default: "other",
    },
    accessTier: {
        type: String,
        enum: ["free", "paid", "vip"],
        default: "free",
    },
    capacity: { type: Number, min: 1 },
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    tags: { type: [String], default: [] },
    coverImageUrl: { type: String },
    isPublished: { type: Boolean, default: true },
}, { timestamps: true });
eventSchema.index({ startAt: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ accessTier: 1 });
exports.Event = (0, mongoose_1.model)("Event", eventSchema);
const eventRsvpSchema = new mongoose_1.Schema({
    event: { type: mongoose_1.Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
        type: String,
        enum: ["going", "interested", "cancelled"],
        default: "going",
    },
    remindersEnabled: { type: Boolean, default: true },
}, { timestamps: true });
// One RSVP per user per event
eventRsvpSchema.index({ event: 1, user: 1 }, { unique: true });
exports.EventRsvp = (0, mongoose_1.model)("EventRsvp", eventRsvpSchema);
