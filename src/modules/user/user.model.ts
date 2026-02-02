import { Schema, model, Document } from "mongoose";
import type {
  UserRole,
  MembershipTier,
  ThemePreference,
  AuthProvider,
  LinkedAccount,
  UserStatus,
} from "./user.types";

export interface IUser extends Document {
  fullName: string;
  email: string;
  phone?: string;
  username: string;
  password: string;
  dateOfBirth: Date;
  role: UserRole;
  membershipTier: MembershipTier;
  stripeCustomerId?: string;

  // New for Figma flows
  avatarUrl?: string;
  avatarKey?: string;
  theme: ThemePreference;
  language: string;
  linkedAccounts: LinkedAccount[];
  status: UserStatus;

  passwordResetToken?: string;
  passwordResetExpires?: Date;
}

const LinkedAccountSchema = new Schema<LinkedAccount>(
  {
    provider: {
      type: String,
      enum: ["google", "facebook", "apple"],
      required: true,
    },
    providerId: { type: String, required: true },
    email: { type: String },
    linkedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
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
    avatarKey: { type: String },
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
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);

export type {
  UserRole,
  MembershipTier,
  ThemePreference,
  AuthProvider,
  LinkedAccount,
  UserStatus,
} from "./user.types";
