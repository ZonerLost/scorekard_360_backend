import type { MembershipTier } from "../user/user.model";

export interface AdminCreatePlanInput {
  name: string;
  key: MembershipTier;
  stripeProductId?: string;
  stripePriceId?: string;
  priceMonthly: number;
  currency?: string;
  billingInterval?: "month" | "year";
  description?: string;
  benefits?: string[];
}

export interface AdminUpdatePlanInput {
  name?: string;
  stripeProductId?: string;
  stripePriceId?: string;
  priceMonthly?: number;
  currency?: string;
  billingInterval?: "month" | "year";
  description?: string;
  benefits?: string[];
  isActive?: boolean;
}

export interface AdminListPlansQuery {
  // currently no filters, placeholder for future use
}

export interface SubscribeToPlanInput {
  planKey: MembershipTier;
}
