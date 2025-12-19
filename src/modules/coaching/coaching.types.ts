import type { MembershipTier } from "../user/user.model";

export type CoachingContentType = "video" | "article" | "tip";
export type CoachingSessionType = "group" | "one-on-one";

export interface FounderDetails {
  name: string;
  slug: string;
  title?: string;
  industry?: string;
  bio: string;
  expertise: string[];
  avatarUrl?: string;
  heroImageUrl?: string;
  socials?: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    youtube?: string;
    website?: string;
  };
  isActive: boolean;
  email?: string;
}

export interface CoachingContent {
  title: string;
  slug: string;
  type: CoachingContentType;
  founder?: string | FounderDetails;
  summary?: string;
  body?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  accessTier: MembershipTier;
  isPublished: boolean;
  publishedAt?: Date;
  tags: string[];
  durationSeconds?: number | null;
  viewsCount?: number;
}

export interface CoachingContentFilterOptions {
  page?: number;
  limit?: number;
  type?: CoachingContentType;
  founderId?: string;
  publishedOnly?: boolean;
}

export interface CoachingSessionFilterOptions {
  page?: number;
  limit?: number;
  type?: CoachingSessionType;
  from?: Date;
  to?: Date;
  founderId?: string;
  publishedOnly?: boolean;
}

export type SessionBookingStatus = "booked" | "cancelled";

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
