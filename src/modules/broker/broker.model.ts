import { Schema, model, Document, Types } from "mongoose";

export type BrokerStatus = "pending" | "approved" | "suspended";

export interface IBrokerProfile extends Document {
  user: Types.ObjectId;
  brokerCode: string;
  status: BrokerStatus;
  totalEarnings: number;
  availableBalance: number;
  totalReferrals: number;
  notes?: string;
}

const brokerProfileSchema = new Schema<IBrokerProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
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
  },
  { timestamps: true }
);

export const BrokerProfile = model<IBrokerProfile>(
  "BrokerProfile",
  brokerProfileSchema
);

export type ReferralStatus = "pending" | "earned" | "paid";

export interface IBrokerReferral extends Document {
  broker: Types.ObjectId;
  referredUser: Types.ObjectId;
  amount: number;
  status: ReferralStatus;
}

const brokerReferralSchema = new Schema<IBrokerReferral>(
  {
    broker: {
      type: Schema.Types.ObjectId,
      ref: "BrokerProfile",
      required: true,
    },
    referredUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, default: 30 },
    status: {
      type: String,
      enum: ["pending", "earned", "paid"],
      default: "earned", // assume auto-earned on activation
    },
  },
  { timestamps: true }
);

brokerReferralSchema.index({ broker: 1, referredUser: 1 }, { unique: true });

export const BrokerReferral = model<IBrokerReferral>(
  "BrokerReferral",
  brokerReferralSchema
);
