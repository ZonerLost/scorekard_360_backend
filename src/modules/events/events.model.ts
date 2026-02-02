import { Schema, model, Document, Types } from "mongoose";
import type { EventType, EventAccessTier, RSVPStatus } from "./events.types";

export interface IEvent extends Document {
  title: string;
  description?: string;
  location: string;
  isOnline: boolean;
  joinLink?: string;
  startAt: Date;
  endAt: Date;
  type: EventType;
  accessTier: EventAccessTier; // "free" | "paid" | "vip"
  capacity?: number;
  createdBy: Types.ObjectId;
  tags: string[];
  coverImageUrl?: string;
  coverImageKey?: string;
  isPublished: boolean;
}

const eventSchema = new Schema<IEvent>(
  {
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
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tags: { type: [String], default: [] },
    coverImageUrl: { type: String },
    coverImageKey: { type: String },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

eventSchema.index({ startAt: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ accessTier: 1 });

export const Event = model<IEvent>("Event", eventSchema);

export interface IEventRsvp extends Document {
  event: Types.ObjectId;
  user: Types.ObjectId;
  status: RSVPStatus;
  remindersEnabled: boolean;
}

const eventRsvpSchema = new Schema<IEventRsvp>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["going", "interested", "cancelled"],
      default: "going",
    },
    remindersEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// One RSVP per user per event
eventRsvpSchema.index({ event: 1, user: 1 }, { unique: true });

export const EventRsvp = model<IEventRsvp>("EventRsvp", eventRsvpSchema);
