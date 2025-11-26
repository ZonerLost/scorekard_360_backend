import type { MembershipTier } from "../user/user.model";

export interface AdminCreatePlanInput {
  name: string;
  key: MembershipTier;
  priceMonthly: number;
  currency?: string;
  description?: string;
  benefits?: string[];
}

export interface AdminUpdatePlanInput {
  name?: string;
  priceMonthly?: number;
  currency?: string;
  description?: string;
  benefits?: string[];
  isActive?: boolean;
}

export interface AdminListPlansQuery {
  // currently no filters, placeholder for future use
}

export interface SubscribeToPlanInput {
  planKey?: MembershipTier;
}
