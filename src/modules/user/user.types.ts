
export type UserRole = "user" | "broker" | "admin";
export type MembershipTier = "free" | "paid" | "vip";
export type ThemePreference = "light" | "dark" | "system";
export type AuthProvider = "google" | "facebook" | "apple";
export type UserStatus = "active" | "deactivated";

export interface LinkedAccount {
  provider: AuthProvider;
  providerId: string;
  email?: string;
  linkedAt: Date;
}

export type UpdateProfileInput = Partial<{
  fullName: string;
  phone: string;
  username: string;
  avatarUrl: string;
  avatarKey: string;
  dateOfBirth: Date;
}>;

export interface UpdateSettingsInput {
  theme?: ThemePreference;
  language?: string;
}

export interface LinkAccountInput {
  provider: AuthProvider;
  providerId: string;
  email?: string;
}

export interface ListUsersParams {
  page?: number;
  limit?: number;
  role?: UserRole;
  membershipTier?: MembershipTier;
}

export type UpdateMembershipInput = MembershipTier;
