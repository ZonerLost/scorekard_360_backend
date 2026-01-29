"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CoachingSessionBooking = exports.CoachingSession = exports.CoachingContent = exports.Founder = void 0;
const mongoose_1 = require("mongoose");
const founderSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    title: { type: String, trim: true },
    industry: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    bio: { type: String, required: true },
    expertise: {
        type: [String],
        default: [],
    },
    avatarUrl: { type: String },
    heroImageUrl: { type: String },
    socials: {
        instagram: { type: String },
        facebook: { type: String },
        tiktok: { type: String },
        youtube: { type: String },
        website: { type: String },
    },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.Founder = (0, mongoose_1.model)("Founder", founderSchema);
const coachingContentSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    type: {
        type: String,
        enum: ["video", "article", "tip"],
        required: true,
    },
    founder: { type: mongoose_1.Schema.Types.ObjectId, ref: "Founder" },
    summary: { type: String },
    body: { type: String },
    videoUrl: { type: String },
    thumbnailUrl: { type: String },
    accessTier: {
        type: String,
        enum: ["free", "paid", "vip"],
        default: "free",
        required: true,
    },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date },
    tags: { type: [String], default: [] },
    durationSeconds: { type: Number, min: 0, default: null },
    viewsCount: { type: Number, min: 0, default: 0 },
}, { timestamps: true });
coachingContentSchema.index({ type: 1, accessTier: 1, isPublished: 1 });
exports.CoachingContent = (0, mongoose_1.model)("CoachingContent", coachingContentSchema);
const coachingSessionSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    founder: { type: mongoose_1.Schema.Types.ObjectId, ref: "Founder", required: true },
    type: {
        type: String,
        enum: ["group", "one-on-one"],
        required: true,
    },
    description: { type: String },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    accessTier: {
        type: String,
        enum: ["free", "paid", "vip"],
        default: "paid",
        required: true,
    },
    maxParticipants: { type: Number, default: null },
    isPublished: { type: Boolean, default: true },
    isBookable: { type: Boolean, default: true },
}, { timestamps: true });
coachingSessionSchema.index({ startAt: 1 });
coachingSessionSchema.index({ accessTier: 1, isPublished: 1 });
exports.CoachingSession = (0, mongoose_1.model)("CoachingSession", coachingSessionSchema);
const coachingSessionBookingSchema = new mongoose_1.Schema({
    session: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "CoachingSession",
        required: true,
    },
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
        type: String,
        enum: ["booked", "cancelled"],
        default: "booked",
    },
    createdAt: { type: Date, default: Date.now },
}, { timestamps: true });
coachingSessionBookingSchema.index({ session: 1, user: 1, status: 1 });
exports.CoachingSessionBooking = (0, mongoose_1.model)("CoachingSessionBooking", coachingSessionBookingSchema);
