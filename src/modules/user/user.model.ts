import { Schema, model, Document } from "mongoose";

export type UserRole = "user" | "broker" | "admin";
export type MembershipTier = "free" | "paid" | "vip";

export interface IUser extends Document {
  fullName: string;
  email: string;
  phone?: string;
  username: string;
  password: string;
  dateOfBirth: Date;
  role: UserRole;
  membershipTier: MembershipTier;
}

const userSchema = new Schema<IUser>(
  {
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
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);
