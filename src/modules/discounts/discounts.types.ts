import type { MembershipTier } from "../user/user.model";

export type DiscountCategory =
  | "dining"
  | "travel"
  | "lifestyle"
  | "shopping"
  | "other";

export type DiscountSource = "ptm" | "ssl";

export type RedemptionType = "code" | "qr" | "link";

export interface DiscountFilterOptions {
  page?: number;
  limit?: number;
  category?: DiscountCategory;
  source?: DiscountSource;
  activeOnly?: boolean; // default true
}

export interface NearbyFilterOptions {
  lat: number;
  lng: number;
  radiusKm: number;
}

export const membershipLevelOrder: Record<MembershipTier, number> = {
  free: 0,
  paid: 1,
  vip: 2,
};

export function isUnlockedForTier(
  userTier: MembershipTier,
  requiredTier: MembershipTier
): boolean {
  return membershipLevelOrder[userTier] >= membershipLevelOrder[requiredTier];
}
