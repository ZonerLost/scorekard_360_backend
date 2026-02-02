import { Schema, model, Document, Types } from "mongoose";
import type {
  CoachingContentType,
  CoachingSessionType,
  SessionBookingStatus,
} from "./coaching.types";
import type { MembershipTier } from "../user/user.model";

// ---------- Founder ----------

export interface IFounder extends Document {
  name: string;
  slug: string; // e.g. "sunil-gadtuala"
  title?: string; // e.g. "Real Estate Investor"
  industry?: string; // e.g. "Real Estate"
  email?: string;
  bio: string;
  expertise: string[];
  avatarUrl?: string;
  avatarKey?: string;
  heroImageUrl?: string;
  heroImageKey?: string;
  socials: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    youtube?: string;
    website?: string;
  };
  isActive: boolean;
}

const founderSchema = new Schema<IFounder>(
  {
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
    avatarKey: { type: String },
    heroImageUrl: { type: String },
    heroImageKey: { type: String },
    socials: {
      instagram: { type: String },
      facebook: { type: String },
      tiktok: { type: String },
      youtube: { type: String },
      website: { type: String },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Founder = model<IFounder>("Founder", founderSchema);

// ---------- Coaching Content ----------

export interface ICoachingContent extends Document {
  title: string;
  slug: string;
  type: CoachingContentType;
  founder?: Types.ObjectId;
  summary?: string;
  body?: string;
  videoUrl?: string;
  videoKey?: string;
  thumbnailUrl?: string;
  thumbnailKey?: string;
  accessTier: MembershipTier;
  isPublished: boolean;
  publishedAt?: Date;
  tags: string[];
  durationSeconds?: number | null;
  viewsCount?: number;
}

const coachingContentSchema = new Schema<ICoachingContent>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    type: {
      type: String,
      enum: ["video", "article", "tip"],
      required: true,
    },
    founder: { type: Schema.Types.ObjectId, ref: "Founder" },
    summary: { type: String },
    body: { type: String },
    videoUrl: { type: String },
    videoKey: { type: String },
    thumbnailUrl: { type: String },
    thumbnailKey: { type: String },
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
  },
  { timestamps: true }
);

coachingContentSchema.index({ type: 1, accessTier: 1, isPublished: 1 });

export const CoachingContent = model<ICoachingContent>(
  "CoachingContent",
  coachingContentSchema
);

// ---------- Coaching Session ----------

export interface ICoachingSession extends Document {
  title: string;
  founder: Types.ObjectId;
  type: CoachingSessionType;
  description?: string;
  startAt: Date;
  endAt: Date;
  accessTier: MembershipTier;
  maxParticipants?: number | null;
  isPublished: boolean;
  isBookable: boolean;
}

const coachingSessionSchema = new Schema<ICoachingSession>(
  {
    title: { type: String, required: true, trim: true },
    founder: { type: Schema.Types.ObjectId, ref: "Founder", required: true },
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
  },
  { timestamps: true }
);

coachingSessionSchema.index({ startAt: 1 });
coachingSessionSchema.index({ accessTier: 1, isPublished: 1 });

export const CoachingSession = model<ICoachingSession>(
  "CoachingSession",
  coachingSessionSchema
);

// ---------- Session Booking ----------

export interface ICoachingSessionBooking extends Document {
  session: Types.ObjectId;
  user: Types.ObjectId;
  status: SessionBookingStatus;
  createdAt: Date;
}

const coachingSessionBookingSchema = new Schema<ICoachingSessionBooking>(
  {
    session: {
      type: Schema.Types.ObjectId,
      ref: "CoachingSession",
      required: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["booked", "cancelled"],
      default: "booked",
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

coachingSessionBookingSchema.index({ session: 1, user: 1, status: 1 });

export const CoachingSessionBooking = model<ICoachingSessionBooking>(
  "CoachingSessionBooking",
  coachingSessionBookingSchema
);
