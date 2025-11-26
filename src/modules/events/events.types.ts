import type { MembershipTier } from "../user/user.model";

/**
 * The minimum membership tier required to access an event.
 * "free" | "paid" | "vip"
 */
export type EventAccessTier = MembershipTier;

/**
 * High-level type of event for filtering.
 */
export type EventType =
  | "luxury"
  | "business"
  | "retreat"
  | "networking"
  | "other";

/**
 * RSVP status for a user on an event.
 */
export type RSVPStatus = "going" | "interested" | "cancelled";

export interface EventFilterOptions {
  page?: number;
  limit?: number;
  from?: Date;
  to?: Date;
  type?: EventType;
  includeAllAccessTiers?: boolean;
}

/**
 * Simple mapping to compare MembershipTier levels
 */
export const membershipLevelOrder: Record<MembershipTier, number> = {
  free: 0,
  paid: 1,
  vip: 2,
};

export function canAccessTier(
  userTier: MembershipTier,
  requiredTier: EventAccessTier
): boolean {
  return membershipLevelOrder[userTier] >= membershipLevelOrder[requiredTier];
}
