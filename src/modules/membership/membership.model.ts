import { Schema, model, Document, Types } from "mongoose";
import type { MembershipTier } from "../user/user.model";

export interface IMembershipPlan extends Document {
  name: string; // e.g. "Free", "Paid Membership", "VIP Membership"
  key: MembershipTier; // "free" | "paid" | "vip"
  stripeProductId?: string;
  stripePriceId?: string;
  priceMonthly: number; // 0 for free
  currency: string; // e.g. "USD"
  billingInterval?: "month" | "year";
  description?: string;
  benefits: string[];
  isActive: boolean;
}

const membershipPlanSchema = new Schema<IMembershipPlan>(
  {
    name: { type: String, required: true, trim: true },
    key: {
      type: String,
      enum: ["free", "paid", "vip"],
      required: true,
      unique: true,
    },
    stripeProductId: { type: String },
    stripePriceId: { type: String },
    priceMonthly: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "USD" },
    billingInterval: { type: String, enum: ["month", "year"], default: "month" },
    description: { type: String },
    benefits: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const MembershipPlan = model<IMembershipPlan>(
  "MembershipPlan",
  membershipPlanSchema,
);

export type SubscriptionStatus = "active" | "canceled" | "expired";

export interface ISubscription extends Document {
  user: Types.ObjectId;
  plan: Types.ObjectId;
  status: SubscriptionStatus;
  startedAt: Date;
  validUntil?: Date;
  provider?: "manual" | "stripe" | "ptm";
  providerSubscriptionId?: string;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    plan: {
      type: Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "canceled", "expired"],
      default: "active",
    },
    startedAt: { type: Date, default: Date.now },
    validUntil: { type: Date },
    provider: {
      type: String,
      enum: ["manual", "stripe", "ptm"],
      default: "manual",
    },
    providerSubscriptionId: { type: String },
  },
  { timestamps: true },
);

export const Subscription = model<ISubscription>(
  "Subscription",
  subscriptionSchema,
);
