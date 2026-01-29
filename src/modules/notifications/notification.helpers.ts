import { AppError } from "../../utils/AppError";
import type { MembershipTier, UserRole } from "../user/user.model";
import type { NotificationLevel, NotificationType } from "./notification.types";

const NOTIFICATION_TYPES: NotificationType[] = [
  "system",
  "membership",
  "broker",
  "event",
  "discount",
  "coaching",
];

const NOTIFICATION_LEVELS: NotificationLevel[] = [
  "info",
  "success",
  "warning",
  "error",
];

const USER_ROLES: UserRole[] = ["user", "broker", "admin"];
const MEMBERSHIP_TIERS: MembershipTier[] = ["free", "paid", "vip"];

export function clampInt(value: unknown, def: number, min: number, max: number) {
  const n = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(n)) return def;
  return Math.max(min, Math.min(max, n));
}

export function isDuplicateKeyError(err: unknown): err is { code: number } {
  if (typeof err !== "object" || err === null) return false;
  const code = (err as Record<string, unknown>).code;
  return typeof code === "number" && code === 11000;
}

export function isNotificationType(value: unknown): value is NotificationType {
  return (
    typeof value === "string" &&
    (NOTIFICATION_TYPES as string[]).includes(value)
  );
}

export function isNotificationLevel(value: unknown): value is NotificationLevel {
  return (
    typeof value === "string" &&
    (NOTIFICATION_LEVELS as string[]).includes(value)
  );
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as string[]).includes(value);
}

export function isMembershipTier(value: unknown): value is MembershipTier {
  return (
    typeof value === "string" && (MEMBERSHIP_TIERS as string[]).includes(value)
  );
}

export function parseOptionalDate(value: unknown): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new AppError("Invalid expiresAt", 400);
  }
  return date;
}

export function parseOptionalRecord(
  value: unknown
): Record<string, unknown> | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "object" || value === null) return undefined;
  if (Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

export function parseBool(value: unknown): boolean {
  return value === true || value === "true" || value === "1" || value === 1;
}

