// src/modules/discounts/discounts.model.ts
import { Schema, model, Document, Types } from "mongoose";
import type {
  DiscountCategory,
  DiscountSource,
  RedemptionType,
} from "./discounts.types";
import type { MembershipTier } from "../user/user.model";

export interface IDiscountLocation {
  type: "Point";
  coordinates: [number, number]; // [lng, lat]
  address?: string;
  city?: string;
  country?: string;
}

export interface IDiscountOffer extends Document {
  title: string;
  merchantName: string;
  category: DiscountCategory;
  description?: string;
  terms?: string;
  code?: string;
  qrCodeUrl?: string;
  qrCodeKey?: string;
  redemptionType: RedemptionType;
  url?: string;
  accessTier: MembershipTier; // min tier to unlock
  source: DiscountSource; // "ptm" | "ssl"
  isActive: boolean;
  validFrom?: Date;
  validTo?: Date;
  locations: IDiscountLocation[];
  tags: string[];
}

export interface IDiscountRedemption extends Document {
  offer: Types.ObjectId;
  user: Types.ObjectId;
  redeemedAt: Date;
  channel: "in-app";
}

const locationSchema = new Schema<IDiscountLocation>(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
    },
    address: { type: String },
    city: { type: String },
    country: { type: String },
  },
  { _id: false }
);

const discountOfferSchema = new Schema<IDiscountOffer>(
  {
    title: { type: String, required: true, trim: true },
    merchantName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["dining", "travel", "lifestyle", "shopping", "other"],
      required: true,
    },
    description: { type: String },
    terms: { type: String },
    code: { type: String },
    qrCodeUrl: { type: String },
    qrCodeKey: { type: String },
    redemptionType: {
      type: String,
      enum: ["code", "qr", "link"],
      required: true,
      default: "code",
    },
    url: { type: String },
    accessTier: {
      type: String,
      enum: ["free", "paid", "vip"],
      default: "paid", // discount program is a core feature for paid+vip
      required: true,
    },
    source: {
      type: String,
      enum: ["ptm", "ssl"],
      default: "ptm",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    validFrom: { type: Date },
    validTo: { type: Date },
    locations: {
      type: [locationSchema],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

discountOfferSchema.index({ category: 1 });
discountOfferSchema.index({ accessTier: 1 });
discountOfferSchema.index({ isActive: 1 });
// For "In My Area" locator
discountOfferSchema.index({ locations: "2dsphere" });

export const DiscountOffer = model<IDiscountOffer>(
  "DiscountOffer",
  discountOfferSchema
);

const discountRedemptionSchema = new Schema<IDiscountRedemption>(
  {
    offer: {
      type: Schema.Types.ObjectId,
      ref: "DiscountOffer",
      required: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    redeemedAt: { type: Date, default: Date.now },
    channel: {
      type: String,
      enum: ["in-app"],
      default: "in-app",
    },
  },
  { timestamps: true }
);

discountRedemptionSchema.index({ offer: 1, user: 1, redeemedAt: -1 });

export const DiscountRedemption = model<IDiscountRedemption>(
  "DiscountRedemption",
  discountRedemptionSchema
);
