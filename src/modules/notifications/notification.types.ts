import type { MembershipTier, UserRole } from "../user/user.model";

export type NotificationType =
  | "system"
  | "membership"
  | "broker"
  | "event"
  | "discount"
  | "coaching";

export type NotificationLevel = "info" | "success" | "warning" | "error";

export type NotificationData = Record<string, unknown>;

export interface CreateNotificationInput {
  user: string; // recipient userId
  title: string;
  message: string;
  type?: NotificationType;
  level?: NotificationLevel;
  data?: NotificationData;
  dedupeKey?: string | null; // optional: prevent duplicates per user
  expiresAt?: Date | null; // optional: auto-expire via TTL
}

export interface AdminBroadcastInput {
  title: string;
  message: string;
  type?: NotificationType;
  level?: NotificationLevel;
  data?: NotificationData;

  // target filters (optional)
  userIds?: string[]; // explicit list
  roles?: UserRole[];
  membershipTiers?: MembershipTier[];

  // optional dedupe
  dedupeKey?: string;

  // optional TTL
  expiresAt?: Date | null;
}
